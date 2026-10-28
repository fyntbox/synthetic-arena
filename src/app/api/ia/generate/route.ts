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
  return raw.trim().replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
}

function extractJSON(text: string): any {
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('No JSON object found in response');
  }
  const slice = text.substring(firstBrace, lastBrace + 1);
  try {
    return JSON.parse(slice);
  } catch {
    const sanitized = slice
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/(?<!\\)\n/g, '\\n')
      .replace(/(?<!\\)\r/g, '')
      .replace(/(?<!\\)\t/g, '\\t');
    return JSON.parse(sanitized);
  }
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
    const filter = userId ? { simulationId, userId } : { simulationId };

    // ── Load simulation, latest user flow, and strategy context ─────────────
    const simulation = await prisma.simulation.findUnique({
      where: { id: simulationId },
      include: {
        strategies: {
          include: {
            goals: true,
            ideas: true,
          },
        },
        session: {
          include: {
            personas: { where: { status: { not: 'deleted' } } },
          },
        },
      },
    });

    const userFlows = await prisma.userFlow.findMany({
      where: { simulationId },
      orderBy: { createdAt: 'desc' },
      take: 1,
    });

    const featureIdea =
      simulation?.featureInput && typeof simulation.featureInput === 'object' && 'idea' in simulation.featureInput
        ? (simulation.featureInput as { idea: string }).idea
        : 'Target Application';

    const strategy = simulation?.strategies?.[0] || null;
    const userFlow = userFlows[0] || null;
    const userFlowSteps = userFlow && Array.isArray(userFlow.steps) ? (userFlow.steps as string[]) : [];

    if (!userFlow || userFlowSteps.length === 0) {
      return NextResponse.json(
        { error: 'Prerequisites missing: User Flows must be generated before Information Architecture can be created.' },
        { status: 400 }
      );
    }

    const systemPrompt = `You are an expert Chief Information Architect.
Your task is to analyze the product idea, the UX User Flow, and the product strategy to design a comprehensive, multi-tiered Information Architecture (IA) tree.

CRITICAL ARCHITECTURE RULES:
1. HIERARCHICAL STRUCTURE (NOT A FLAT LINE):
   - Exactly 1 Root Experience node (type: 'root') representing the application entry.
   - 3 to 4 distinct Navigation Modules (type: 'module') representing the core functional domains (e.g. Dashboard/Operations, Workflows/Cases, Analytics/Audits, Governance/Settings).
   - Under EACH module, 2 to 3 Sub-Pages/Views (type: 'page') that support the steps in the User Flow.
   - Under key pages, 1 to 2 Workflow Tasks/Actions (type: 'action') showing the interactive flows happening on that page.
2. REFLECT THE USER FLOW: The sub-pages and action flows must directly reflect the steps from the User Flow: "${userFlowSteps.join(' -> ') || featureIdea}".
3. STRICT JSON OUTPUT ONLY.`;

    const prompt = `
PRODUCT / FEATURE IDEA:
"${featureIdea}"

STRATEGY PROBLEM & GOALS:
Problem: ${strategy?.problemStatement || 'N/A'}
User Goals: ${(strategy?.goals || []).filter((g: any) => g.type === 'user').map((g: any) => g.content).join('; ') || 'N/A'}

USER FLOW STEPS:
${userFlowSteps.map((step, i) => `${i + 1}. ${step}`).join('\n') || 'No explicit user flow yet'}

Generate the hierarchical Information Architecture tree.

Output strictly valid JSON:
{
  "root": {
    "label": "App Name or Main Portal",
    "type": "root"
  },
  "modules": [
    {
      "label": "Module 1 Name (e.g. Operations Console)",
      "type": "module",
      "pages": [
        {
          "label": "Screen 1.1 Name",
          "type": "page",
          "actions": [
            { "label": "Action / Flow 1.1.1", "type": "action" }
          ]
        },
        {
          "label": "Screen 1.2 Name",
          "type": "page",
          "actions": []
        }
      ]
    },
    {
      "label": "Module 2 Name (e.g. Workflow Manager)",
      "type": "module",
      "pages": [
        {
          "label": "Screen 2.1 Name",
          "type": "page",
          "actions": [
            { "label": "Action / Flow 2.1.1", "type": "action" }
          ]
        }
      ]
    },
    {
      "label": "Module 3 Name (e.g. Intelligence & Audits)",
      "type": "module",
      "pages": [
        {
          "label": "Screen 3.1 Name",
          "type": "page",
          "actions": []
        }
      ]
    }
  ]
}
    `.trim();

    const rawResult = await callLLM(prompt, systemPrompt);
    const parsed = extractJSON(rawResult) as {
      root: { label: string; type: string };
      modules: Array<{
        label: string;
        type: string;
        pages: Array<{
          label: string;
          type: string;
          actions?: Array<{ label: string; type: string }>;
        }>;
      }>;
    };

    if (!parsed || !parsed.modules || !Array.isArray(parsed.modules)) {
      throw new Error('Invalid IA structure returned by LLM');
    }

    // Clear existing IA for this simulation
    await prisma.iaNode.deleteMany({ where: { simulationId } });
    await prisma.iaEdge.deleteMany({ where: { simulationId } });

    const nodesData: Array<{ label: string; type: string; tempId: string }> = [];
    const edgesData: Array<{ sourceTempId: string; targetTempId: string; label: string }> = [];

    // 1. Root Node
    const rootTempId = 'root-node';
    nodesData.push({
      label: parsed.root?.label || `${featureIdea} Hub`,
      type: 'root',
      tempId: rootTempId,
    });

    // 2. Modules, Sub-Pages, and Actions
    parsed.modules.forEach((mod, modIdx) => {
      const modTempId = `mod-${modIdx}`;
      nodesData.push({
        label: mod.label,
        type: 'module',
        tempId: modTempId,
      });

      // Connect Root -> Module
      edgesData.push({
        sourceTempId: rootTempId,
        targetTempId: modTempId,
        label: 'navigation',
      });

      // Pages under module
      if (Array.isArray(mod.pages)) {
        mod.pages.forEach((page, pageIdx) => {
          const pageTempId = `mod-${modIdx}-page-${pageIdx}`;
          nodesData.push({
            label: page.label,
            type: 'page',
            tempId: pageTempId,
          });

          // Connect Module -> Page
          edgesData.push({
            sourceTempId: modTempId,
            targetTempId: pageTempId,
            label: 'sections',
          });

          // Actions under page
          if (Array.isArray(page.actions)) {
            page.actions.forEach((act, actIdx) => {
              const actTempId = `mod-${modIdx}-page-${pageIdx}-act-${actIdx}`;
              nodesData.push({
                label: act.label,
                type: 'action',
                tempId: actTempId,
              });

              // Connect Page -> Action
              edgesData.push({
                sourceTempId: pageTempId,
                targetTempId: actTempId,
                label: 'flow',
              });
            });
          }
        });
      }
    });

    // 3. Persist Nodes to DB
    const createdNodes = await Promise.all(
      nodesData.map(async (n) => {
        const node = await prisma.iaNode.create({
          data: {
            simulationId,
            userId,
            label: n.label,
            type: n.type,
            metadata: {},
          },
        });
        return { ...node, tempId: n.tempId };
      })
    );

    // Map tempIds to real UUIDs for edges
    const tempIdToUuid = createdNodes.reduce((acc, node) => {
      acc[node.tempId] = node.id;
      return acc;
    }, {} as Record<string, string>);

    // 4. Persist Edges to DB
    const createdEdges = await Promise.all(
      edgesData.map((e) =>
        prisma.iaEdge.create({
          data: {
            simulationId,
            userId,
            source: tempIdToUuid[e.sourceTempId],
            target: tempIdToUuid[e.targetTempId],
            label: e.label,
          },
        })
      )
    );

    return NextResponse.json({
      nodes: createdNodes,
      edges: createdEdges,
    });
  } catch (error) {
    console.error('[IA_GENERATE]', error);
    return NextResponse.json({ error: sanitizeErrorMessage(error, 'Failed to generate Information Architecture') }, { status: 500 });
  }
}
