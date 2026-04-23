import { NextRequest, NextResponse } from 'next/server';
import { getPrisma } from '../../../lib/prisma';
import { buildFocusGroupContext } from '../../../lib/contextBuilder';
import { v4 as uuidv4 } from 'uuid';
import { getPersonaMemory, saveMessages } from '../../../lib/database';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.1-8b-instruct:free';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

function shuffle<T>(arr: T[]): T[] {
  return arr.sort(() => Math.random() - 0.5);
}

export async function POST(request: NextRequest) {
  try {
    const prisma = getPrisma();
    const { simulation_id, topic, feature_idea, previous_messages } = await request.json();

    if (!simulation_id || !topic || !feature_idea) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === 'your_openrouter_api_key_here') {
      return NextResponse.json({ error: 'OpenRouter API key not configured' }, { status: 500 });
    }

    // 1. Get active agents
    const simulation = await prisma.simulation.findUnique({
      where: { id: simulation_id },
      include: {
        simulationAgents: {
          where: { isActive: true },
          include: { persona: true }
        }
      }
    });

    if (!simulation) {
      return NextResponse.json({ error: 'Simulation not found' }, { status: 404 });
    }

    const agents = simulation.simulationAgents;
    if (agents.length === 0) {
      return NextResponse.json({ error: 'No active agents' }, { status: 400 });
    }

    const allPersonas = agents.map(a => ({ name: a.persona.name, archetype: a.persona.archetype }));
    const responseMessages = [];

    // 2. Interaction Engine Core Loop
    for (const agent of shuffle(agents)) {
      const p = agent.persona;
      const traits = p.traits as any;
      const persona = {
        id: p.id,
        name: p.name,
        age: p.age,
        avatar: p.avatar,
        archetype: p.archetype,
        goals: p.goals as string[],
        frustrations: p.frustrations as string[],
        techComfort: traits?.techComfort || 5,
        behavioralBiases: traits?.behavioralBiases || [],
        background: traits?.background || '',
        personality: traits?.personality || '',
      };
      
      const memory = await getPersonaMemory(persona.id);
      
      const previousResponses: { personaName: string; content: string }[] = [];
      if (previous_messages) {
        for (const msg of previous_messages) {
          if (msg.role === 'assistant' && msg.personaName) {
            previousResponses.push({ personaName: msg.personaName, content: msg.content });
          }
        }
      }
      for (const msg of responseMessages) {
        previousResponses.push({ personaName: msg.personaName, content: msg.content });
      }

      const conversationContext = buildFocusGroupContext({
        persona,
        allPersonas,
        memory,
        topic,
        featureIdea: feature_idea,
        previousResponses,
      });

      const response = await fetch(OPENROUTER_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
          'X-Title': 'Synthetic Arena - Simulation',
        },
        body: JSON.stringify({
          model: OPENROUTER_MODEL,
          messages: conversationContext,
          temperature: 0.75,
          max_tokens: 400,
        }),
      });

      if (!response.ok) {
        console.error(`Simulation loop error: ${response.status}`);
        continue;
      }

      const data = await response.json();
      let content = data.choices?.[0]?.message?.content || '';

      if (content) {
        let confidence = 'Medium';
        const confidenceRegex = /```json\s*\{[^}]*"confidence"\s*:\s*"(Low|Medium|High)"[^}]*\}\s*```/i;
        const match = content.match(confidenceRegex);
        if (match) {
          confidence = match[1];
          content = content.replace(match[0], '').trim();
        }

        const newMsg = {
          id: uuidv4(),
          role: 'assistant' as const,
          content,
          personaId: persona.id,
          personaName: persona.name,
          confidence,
          timestamp: new Date().toISOString(),
        };
        
        responseMessages.push(newMsg);
      }
    }

    if (simulation.sessionId && responseMessages.length > 0) {
      // Save messages using session id (simulation belongs to session)
      const allMessagesToSave = responseMessages.map(m => ({ ...m, messageType: 'focus_group' as const }));
      await saveMessages(simulation.sessionId, allMessagesToSave, 'focus_group');
    }

    return NextResponse.json({
      discussion: responseMessages,
      background_summary: [],
      conflicts: [],
      insights: "",
      confidence: "medium"
    });
  } catch (error) {
    console.error('Simulation run error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
