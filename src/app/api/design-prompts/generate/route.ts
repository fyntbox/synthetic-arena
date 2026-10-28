import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { getValidUserId } from '../../../lib/auth';
import { getEffectiveAIConfig, AIResolvedConfig } from '../../../lib/aiConfig';
import { sanitizeErrorMessage } from '../../../lib/errors';

let currentRequestConfig: AIResolvedConfig | null = null;

async function callLLM(prompt: string, systemPrompt: string, reqConfig?: AIResolvedConfig): Promise<string> {
  const aiConfig = reqConfig || currentRequestConfig || getEffectiveAIConfig();
  const apiKey = aiConfig.apiKey;
  const model = aiConfig.model;
  const url = aiConfig.endpoint;

  const headers: Record<string, string> = {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };
  if (aiConfig.provider === 'openrouter') {
    headers['HTTP-Referer'] = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    headers['X-Title'] = 'Synex Flow';
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      max_tokens: 4000,
    }),
  });

  if (!response.ok) {
    throw new Error(`LLM API error: ${response.status}`);
  }

  const data = await response.json();
  const raw = data.choices?.[0]?.message?.content || '';
  return raw.trim().replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
}

/**
 * Robust JSON extraction that handles unescaped newlines, trailing commas,
 * or partial JSON string escapes frequently emitted by LLMs.
 */
function extractJSON(text: string): any {
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('No JSON object found in LLM response');
  }

  const slice = text.substring(firstBrace, lastBrace + 1);

  // Attempt 1: Direct JSON.parse
  try {
    return JSON.parse(slice);
  } catch (err1) {
    // Attempt 2: Sanitize unescaped newlines/tabs inside string literals
    try {
      const sanitized = slice
        .replace(/,\s*([}\]])/g, '$1') // remove trailing commas
        .replace(/(?<!\\)\n/g, '\\n') // escape raw unescaped newlines
        .replace(/(?<!\\)\r/g, '')
        .replace(/(?<!\\)\t/g, '\\t');
      return JSON.parse(sanitized);
    } catch (err2) {
      // Attempt 3: Regex-based field recovery fallback
      console.warn('[DESIGN_PROMPTS] Falling back to regex extraction for design prompt JSON');
      
      const extractField = (key: string): string => {
        const regex = new RegExp(`"${key}"\\s*:\\s*"([\\s\\S]*?)(?="\\s*,|"\\s*})`, 'i');
        const m = slice.match(regex);
        return m ? m[1].replace(/\\"/g, '"').replace(/\\n/g, '\n').trim() : '';
      };

      const overview = extractField('overview') || 'Enterprise UX interface calibrated for high-confidence user decision making.';
      const typography = extractField('typography') || 'Inter sans-serif; Display: 20px/600, Headings: 15px/600, Body: 13px/400 leading-relaxed, Captions: 11px/500 mono; tracking -0.01em';
      const colors = extractField('colors') || 'Primary: #FFFFFF; Background: #0A0A0A; Surface: rgba(255,255,255,0.04); Border: rgba(255,255,255,0.09); Accents: Indigo #6366F1, Cyan #06B6D4; Success: #10B981; Warning: #F59E0B; Error: #EF4444';
      const spacing = extractField('spacing') || '8pt baseline grid (4px, 8px, 16px, 24px, 32px, 48px); 12-column responsive layout with 24px gutters and 32px horizontal padding';
      const componentStyle = extractField('component_style') || 'Minimalist dark glass cards with 8px border radius and 1px crisp stroke; pill action buttons with subtle hover glow; sleek docked input bars with backdrop blur';
      const borderRadius = extractField('border_radius') || 'System curvature: --radius-none: 0px, --radius-sm: 4px, --radius-base: 6px, --radius-md: 8px, --radius-lg: 12px, --radius-xl: 16px, --radius-full: 9999px';
      const finalPrompt = extractField('final_prompt') || slice;

      return {
        overview,
        global_style: {
          typography,
          colors,
          spacing,
          component_style: componentStyle,
          border_radius: borderRadius,
        },
        final_prompt: finalPrompt,
      };
    }
  }
}

function cleanFormatting(str: string): string {
  if (!str) return '';
  return str
    .replace(/\*\*/g, '') // remove markdown bold asterisks
    .replace(/[\u2014\u2013]|--/g, ', ') // replace em/en dashes with comma
    .replace(/\s*,\s*,+/g, ', ') // deduplicate commas
    .replace(/[ \t]{2,}/g, ' ') // deduplicate spaces
    .trim();
}

function safeStr(val: unknown): string {
  if (typeof val === 'string') return cleanFormatting(val);
  if (Array.isArray(val)) return val.map(safeStr).join(', ');
  if (val && typeof val === 'object') {
    return Object.entries(val as Record<string, unknown>)
      .map(([k, v]) => `${k}: ${safeStr(v)}`)
      .join(' · ');
  }
  return '';
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { simulationId } = body;
    currentRequestConfig = getEffectiveAIConfig(request, body);

    if (!simulationId) {
      return NextResponse.json({ error: 'simulationId is required' }, { status: 400 });
    }

    const userId = await getValidUserId();

    // ── Load simulation, personas, strategy, complete user flow, and IA structure ──
    const simulation = await prisma.simulation.findUnique({
      where: { id: simulationId },
      include: {
        strategies: {
          include: {
            goals: true,
            ideas: true,
            principles: true,
            opportunities: true,
          },
        },
        userFlows: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        iaNodes: true,
        session: {
          include: {
            personas: { where: { status: { not: 'deleted' } } },
          },
        },
      },
    });

    if (!simulation) {
      return NextResponse.json({ error: 'Simulation not found' }, { status: 404 });
    }

    const personas = simulation.session?.personas || [];
    const strategy = simulation.strategies?.[0] || null;
    const userFlow = simulation.userFlows?.[0] || null;
    const iaNodes = simulation.iaNodes || [];

    if (!iaNodes || iaNodes.length === 0) {
      return NextResponse.json(
        { error: 'Prerequisites missing: Information Architecture (Structure) must be generated before Design Prompts can be created.' },
        { status: 400 }
      );
    }

    const featureIdea =
      simulation.featureInput && typeof simulation.featureInput === 'object' && 'idea' in simulation.featureInput
        ? (simulation.featureInput as { idea: string }).idea
        : 'Target Product';

    // Comprehensive Persona Profiles
    const personaContext = personas
      .slice(0, 4)
      .map((p: any) =>
        `- ${p.name} (${p.archetype} - ${p.role || 'Primary User'}): Primary Goals: ${(p.goals || []).join('; ')}. Frustrations: ${(p.frustrations || []).join('; ')}.`
      )
      .join('\n') || 'Standard target audience.';

    // Comprehensive Strategy Context
    const strategyContext = strategy
      ? `Problem Statement: ${strategy.problemStatement}
User Goals: ${(strategy.goals || []).filter((g: any) => g.type === 'user').map((g: any) => g.content).join('; ')}
Business Goals: ${(strategy.goals || []).filter((g: any) => g.type === 'business').map((g: any) => g.content).join('; ')}
Strategic Solution Ideas: ${(strategy.ideas || []).map((i: any) => `${i.title}: ${i.description}`).join('; ')}
Design Principles: ${(strategy.principles || []).map((p: any) => p.content).join('; ')}`
      : 'No strategy available.';

    // Comprehensive User Flow Steps
    const userFlowContext = userFlow && Array.isArray(userFlow.steps) && userFlow.steps.length > 0
      ? `USER JOURNEY FLOW:
Title: ${userFlow.title}
Overview: ${userFlow.description || ''}
Sequential Flow Steps:
${(userFlow.steps as string[]).map((step, idx) => `  Step ${idx + 1}: ${step}`).join('\n')}`
      : `Core Journey: User explores ${featureIdea}, evaluates insights, configures parameters, and exports results.`;

    // Comprehensive Information Architecture Structure
    const rootNodes = iaNodes.filter((n: any) => n.type === 'root');
    const moduleNodes = iaNodes.filter((n: any) => n.type === 'module');
    const pageNodes = iaNodes.filter((n: any) => n.type === 'page');
    const actionNodes = iaNodes.filter((n: any) => n.type === 'action');

    const iaContext = iaNodes.length > 0
      ? `INFORMATION ARCHITECTURE & SITE STRUCTURE:
Application Root: ${rootNodes.map((n: any) => n.label).join(', ') || featureIdea}
Navigation Modules:
${moduleNodes.map((m: any, i: number) => `  Module ${i + 1}: ${m.label}`).join('\n')}
Key Screen Views:
${pageNodes.map((p: any, i: number) => `  View ${i + 1}: ${p.label}`).join('\n')}
Embedded Action Flows:
${actionNodes.map((a: any, i: number) => `  Task: ${a.label}`).join('\n')}`
      : `Information Structure: Dashboard, Core Workflow Views, Analytics, and Settings.`;

    const systemPrompt = `You are a Principal Design Systems Architect and Design Technologist.
Your task is to generate a comprehensive, production-grade Design System Specification and Master Prompt for AI UI generators (Figma AI, Google Stitch, or v0).

CRITICAL ARCHITECTURAL CONSTRAINTS:
1. DEEP GROUNDING IN USER FLOW & INFORMATION ARCHITECTURE:
   The master prompt MUST explicitly incorporate the actual screens, modules, and steps from the User Flow and Information Architecture provided in the context.
2. STRICT FORMATTING RULES (MANDATORY):
   - NO LONG DASHES: Absolutely NEVER use em dashes ('—') or double hyphens ('--') anywhere in your output. Use commas, periods, or colons.
   - NO BOLD ASTERISKS: Absolutely NEVER use '**' or '*' formatting anywhere in the output. Output clean plain text only (e.g. use "1. Navigation Bar: Details" instead of "1. **Navigation Bar** - Details").
   - VALID JSON: Escape all double quotes and newlines within JSON string values.
3. 5 KEY DESIGN SYSTEM TOKENS:
   - typography: font family, scale (Display 20px max, Heading 16px, Body 13px, Monospace 11px), weights, letter spacing.
   - colors: primary brand, background obsidian, surface layers, subtle borders, accent tokens (indigo, cyan), and status tokens (emerald, amber, rose).
   - spacing: 8px spatial grid with 4px sub-grid, layout gutters, page padding, content container widths.
   - component_style: glassmorphic card styling, button variants (primary, ghost, pill), input focus ring, badges.
4. STRICT JSON OUTPUT ONLY.`;

    const promptText = `
PRODUCT FEATURE:
"${featureIdea}"

${strategyContext}

${userFlowContext}

${iaContext}

TARGET AUDIENCE & PERSONAS:
${personaContext}

Generate the design system tokens and copyable master prompt.
Remember: DO NOT use '**' bold asterisks. DO NOT use long dashes ('—' or '--'). Use clean plain text.

Output strictly valid JSON:
{
  "overview": "2 to 3 sentence strategic overview of the product UI and design goals",
  "global_style": {
    "typography": "Inter sans-serif; Display: 20px/600, Headings: 16px/600, Body: 13px/400 leading-relaxed, Captions: 11px/500 mono; tracking -0.01em",
    "colors": "Primary: #FFFFFF; Background: #0A0A0A; Surface: rgba(255,255,255,0.04); Border: rgba(255,255,255,0.09); Accents: Indigo #6366F1, Cyan #06B6D4; Success: #10B981; Warning: #F59E0B; Error: #EF4444",
    "spacing": "8pt baseline grid (4px, 8px, 16px, 24px, 32px, 48px); 12-column responsive layout with 24px gutters and 32px horizontal padding",
    "border_radius": "Geometric scale: 4px for tooltips and micro-tags, 6px for buttons and form inputs, 8px for standard surface cards, 12px for interactive widgets, 16px for feature panels, 9999px for status pills and avatars",
    "component_style": "Minimalist dark glass cards with 8px border radius and 1px crisp stroke; pill action buttons with subtle hover glow; sleek docked input bars with backdrop blur"
  },
  "final_prompt": "Screen-by-screen AI UI master prompt incorporating the Information Architecture modules and User Flow steps..."
}
`.trim();

    const raw = await callLLM(promptText, systemPrompt);
    const parsed = extractJSON(raw) as {
      overview: string;
      global_style: {
        typography: string;
        colors: string;
        spacing: string;
        component_style: string;
      };
      final_prompt: string;
    };

    // Sanitize all output text to guarantee no '**' and no long dashes
    const cleanOverview = cleanFormatting(safeStr(parsed.overview));
    const cleanTypography = cleanFormatting(safeStr(parsed.global_style?.typography));
    const cleanColors = cleanFormatting(safeStr(parsed.global_style?.colors));
    const cleanSpacing = cleanFormatting(safeStr(parsed.global_style?.spacing));
    const cleanComponentStyle = cleanFormatting(safeStr(parsed.global_style?.component_style));
    const cleanFinalPrompt = cleanFormatting(safeStr(parsed.final_prompt));

    const sanitizedBrief = {
      overview: cleanOverview,
      global_style: {
        typography: cleanTypography,
        colors: cleanColors,
        spacing: cleanSpacing,
        component_style: cleanComponentStyle,
      },
      final_prompt: cleanFinalPrompt,
    };

    // Build plain-text comprehensive prompt without markdown bold or dashes
    const plainTextFinalPrompt = [
      `Product UI Design Brief: ${featureIdea}`,
      ``,
      `Strategic UI Overview:`,
      cleanOverview,
      ``,
      `Design System Specifications:`,
      `Typography: ${cleanTypography}`,
      `Color Palette: ${cleanColors}`,
      `Spacing and Grid: ${cleanSpacing}`,
      `Component Styling: ${cleanComponentStyle}`,
      ``,
      `AI UI Generator Instructions:`,
      cleanFinalPrompt,
    ]
      .filter(Boolean)
      .join('\n');

    // Delete old and save new
    await prisma.designPrompt.deleteMany({ where: { simulationId } });

    const saved = await prisma.designPrompt.create({
      data: {
        simulationId,
        screenName: 'Full Product Design Brief',
        context: cleanOverview,
        userGoal: cleanTypography,
        layout: iaNodes.map((n: any) => n.label),
        components: [],
        interactions: [],
        designStyle: `${cleanColors} | ${cleanComponentStyle}`,
        finalPrompt: plainTextFinalPrompt,
        metadata: sanitizedBrief,
      },
    });

    return NextResponse.json({
      record: saved,
      brief: sanitizedBrief,
    });
  } catch (error) {
    console.error('[DESIGN_PROMPTS_GENERATE]', error);
    return NextResponse.json({ error: sanitizeErrorMessage(error, 'Failed to generate design prompt') }, { status: 500 });
  }
}
