import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../lib/prisma';
import { getEffectiveAIConfig } from '../../../lib/aiConfig';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function cleanString(str: any): string {
  if (typeof str !== 'string') return '';
  return str
    .replace(/\*\*/g, '')
    .replace(/—/g, ' - ')
    .replace(/--/g, ' - ')
    .trim();
}

function cleanArray(arr: any): string[] {
  if (!Array.isArray(arr)) return [];
  return arr.map(cleanString).filter(Boolean);
}

function extractJSON(text: string): any {
  const clean = text.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim();
  const firstBrace = clean.indexOf('{');
  const lastBrace = clean.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      return JSON.parse(clean.substring(firstBrace, lastBrace + 1));
    } catch (_) {}
  }
  return JSON.parse(clean);
}

async function parsePdfBuffer(buffer: Buffer): Promise<string> {
  const pdfModule = require('pdf-parse');
  if (pdfModule?.PDFParse) {
    try {
      const worker = require('pdf-parse/worker');
      if (typeof worker?.getData === 'function') {
        pdfModule.PDFParse.setWorker(worker.getData());
      } else if (typeof worker?.getPath === 'function') {
        const { pathToFileURL } = require('url');
        pdfModule.PDFParse.setWorker(pathToFileURL(worker.getPath()).href);
      }
    } catch (workerErr) {
      console.warn('[PDF-PARSE] Worker configuration warning:', workerErr);
    }

    const parser = new pdfModule.PDFParse({ data: buffer });
    try {
      const data = await parser.getText();
      return data.text || '';
    } finally {
      await parser.destroy?.();
    }
  } else if (typeof pdfModule === 'function') {
    const data = await pdfModule(buffer);
    return data.text || '';
  } else if (typeof pdfModule?.default === 'function') {
    const data = await pdfModule.default(buffer);
    return data.text || '';
  } else if (pdfModule?.default?.PDFParse) {
    const parser = new pdfModule.default.PDFParse({ data: buffer });
    try {
      const data = await parser.getText();
      return data.text || '';
    } finally {
      await parser.destroy?.();
    }
  }
  throw new Error('Unsupported pdf-parse module format');
}

async function extractTextFromBuffer(buffer: Buffer, fileName: string): Promise<string> {
  const lowerName = fileName.toLowerCase();

  if (lowerName.endsWith('.pdf')) {
    return await parsePdfBuffer(buffer);
  }

  if (lowerName.endsWith('.docx')) {
    const mammoth = require('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    return result.value || '';
  }

  if (lowerName.endsWith('.doc')) {
    // Basic text extraction for older doc formats
    return buffer.toString('utf-8').replace(/[^\x20-\x7E\r\n\t]/g, ' ');
  }

  // Markdown, Text, JSON, CSV
  return buffer.toString('utf-8');
}

async function extractTextFromFile(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  return await extractTextFromBuffer(buffer, file.name);
}

export async function POST(request: NextRequest) {
  try {
    let simulationId = '';
    let extractedText = '';
    let fileName = '';

    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      simulationId = (formData.get('simulationId') as string) || '';
      const directText = (formData.get('rawText') as string) || '';

      if (file) {
        fileName = file.name;
        extractedText = await extractTextFromFile(file);
      } else if (directText) {
        extractedText = directText;
        fileName = 'pasted_research.txt';
      }
    } else {
      const body = await request.json();
      simulationId = body.simulationId || '';
      fileName = body.fileName || 'uploaded_document';
      if (body.rawText) {
        extractedText = body.rawText;
      } else if (body.fileContent) {
        let b64 = body.fileContent;
        if (b64.includes('base64,')) {
          b64 = b64.split('base64,')[1];
        }
        const buffer = Buffer.from(b64, 'base64');
        extractedText = await extractTextFromBuffer(buffer, fileName);
      }
    }

    if (!extractedText || extractedText.trim().length < 20) {
      return NextResponse.json(
        { error: 'Document appears empty or unreadable. Please provide a valid file with research content.' },
        { status: 400 }
      );
    }

    // Limit text size to ~40,000 characters to stay within LLM context
    const sampleText = extractedText.slice(0, 40000);

    const aiConfig = getEffectiveAIConfig(request);

    const prompt = `You are a Principal UX Researcher analyzing real user research data (such as customer interview transcripts, user testing notes, discovery documents, or field logs).

Analyze the following document thoroughly and understand:
1. Targeted User: Who is the intended end-user or customer discussed in this document? What are their demographics, core needs, and frustrations?
2. Interviewers and Participants: Who conducted the interviews/research, and who were the participants/interviewees (their names, roles, and viewpoints)?
3. Research Scope: What were the research goals, and what are 4-5 key qualitative findings?
4. Empathy Maps: Synthesize 1 to 2 comprehensive Empathy Maps grounded directly in the document:
   - If the participants clearly represent 2 distinct behavioral segments or user mindsets, synthesize 2 empathy maps.
   - Otherwise, synthesize 1 primary empathy map (or 2 if differentiated roles exist).
   - In each empathy map, ground "says", "thinks", "does", "feels", "pains", and "gains" strictly in statements and behaviors from the document.

DOCUMENT CONTENT:
"""
${sampleText}
"""

CRITICAL INSTRUCTIONS:
- Do not use markdown bold asterisks (like **text**). Output clean plain text.
- Do not use long dashes or em dashes. Use simple hyphens if needed.
- Quotes in "says" should reflect real participant quotes or statements from the document.
- In "contributingAgentNames", list the actual participant names or role titles identified in the document who correspond to that map.

Respond with ONLY valid JSON strictly adhering to this schema:
{
  "documentAnalysis": {
    "targetedUser": {
      "title": "Primary user title / archetype (e.g. Senior UX Researcher)",
      "summary": "2-3 sentences summarizing the targeted user and their operational context.",
      "demographics": ["Attribute 1", "Attribute 2", "Attribute 3"],
      "coreNeeds": ["Need 1", "Need 2", "Need 3"],
      "currentFrustrations": ["Frustration 1", "Frustration 2", "Frustration 3"]
    },
    "interviewersAndParticipants": {
      "interviewers": [
        { "name": "Interviewer name or 'Lead UX Researcher'", "role": "Interviewer Role" }
      ],
      "participants": [
        { "name": "Participant name (e.g. Sarah M.)", "role": "Job role or persona", "context": "Organization or background", "highlightQuote": "Notable quote" }
      ],
      "methodology": "Summary of research format (e.g. 1:1 semi-structured discovery interviews, remote sessions)"
    },
    "researchScope": {
      "objective": "What this research evaluated or discovered.",
      "keyFindings": ["Finding 1", "Finding 2", "Finding 3", "Finding 4"]
    }
  },
  "empathyMaps": [
    {
      "id": "map-1",
      "segmentName": "Cohort Segment Name",
      "description": "2 sentences describing this behavioral segment.",
      "contributingAgentNames": ["Participant 1", "Participant 2"],
      "says": ["Quote 1", "Quote 2", "Quote 3", "Quote 4"],
      "thinks": ["Belief 1", "Belief 2", "Belief 3", "Belief 4"],
      "does": ["Action 1", "Action 2", "Action 3", "Action 4"],
      "feels": ["Emotion 1", "Emotion 2", "Emotion 3", "Emotion 4"],
      "pains": ["Obstacle 1", "Obstacle 2", "Obstacle 3", "Obstacle 4"],
      "gains": ["Success metric 1", "Success metric 2", "Success metric 3", "Success metric 4"]
    }
  ]
}`;

    const headers: Record<string, string> = {
      'Authorization': `Bearer ${aiConfig.apiKey}`,
      'Content-Type': 'application/json',
    };
    if (aiConfig.provider === 'openrouter') {
      headers['HTTP-Referer'] = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      headers['X-Title'] = 'Synex Data Upload Analysis';
    }

    const aiRes = await fetch(aiConfig.endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: aiConfig.model,
        messages: [
          { role: 'system', content: 'You are a Principal UX Researcher extracting grounded user research and synthesizing empathy maps in pure JSON format.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 3500,
      }),
    });

    if (!aiRes.ok) {
      const errText = await aiRes.text();
      console.error('[FROM-DOC] LLM API error:', aiRes.status, errText);
      return NextResponse.json({ error: `AI analysis error: ${aiRes.status}` }, { status: 502 });
    }

    const aiData = await aiRes.json();
    const rawContent = aiData.choices?.[0]?.message?.content || '';
    const parsed = extractJSON(rawContent);

    // Clean outputs
    const documentAnalysis = {
      targetedUser: {
        title: cleanString(parsed?.documentAnalysis?.targetedUser?.title || 'Targeted Research User'),
        summary: cleanString(parsed?.documentAnalysis?.targetedUser?.summary || ''),
        demographics: cleanArray(parsed?.documentAnalysis?.targetedUser?.demographics),
        coreNeeds: cleanArray(parsed?.documentAnalysis?.targetedUser?.coreNeeds),
        currentFrustrations: cleanArray(parsed?.documentAnalysis?.targetedUser?.currentFrustrations),
      },
      interviewersAndParticipants: {
        interviewers: Array.isArray(parsed?.documentAnalysis?.interviewersAndParticipants?.interviewers)
          ? parsed.documentAnalysis.interviewersAndParticipants.interviewers.map((inv: any) => ({
              name: cleanString(inv.name || 'UX Researcher'),
              role: cleanString(inv.role || 'Interviewer'),
            }))
          : [{ name: 'Lead UX Researcher', role: 'Interviewer' }],
        participants: Array.isArray(parsed?.documentAnalysis?.interviewersAndParticipants?.participants)
          ? parsed.documentAnalysis.interviewersAndParticipants.participants.map((p: any) => ({
              name: cleanString(p.name || 'Participant'),
              role: cleanString(p.role || 'User'),
              context: cleanString(p.context || ''),
              highlightQuote: cleanString(p.highlightQuote || ''),
            }))
          : [],
        methodology: cleanString(parsed?.documentAnalysis?.interviewersAndParticipants?.methodology || 'Qualitative User Research Analysis'),
      },
      researchScope: {
        objective: cleanString(parsed?.documentAnalysis?.researchScope?.objective || 'Discovery Research Evaluation'),
        keyFindings: cleanArray(parsed?.documentAnalysis?.researchScope?.keyFindings),
      },
    };

    const rawMaps: any[] = Array.isArray(parsed?.empathyMaps) ? parsed.empathyMaps.slice(0, 2) : [];
    const empathyMaps = rawMaps.map((map, idx) => ({
      id: map.id || `empathy-map-${idx + 1}`,
      segmentName: cleanString(map.segmentName || `Cohort Segment ${idx + 1}`),
      description: cleanString(map.description || 'Behavioral archetype synthesized from uploaded research.'),
      contributingAgentNames: cleanArray(map.contributingAgentNames),
      contributingAgentIds: [] as string[],
      says: cleanArray(map.says),
      thinks: cleanArray(map.thinks),
      does: cleanArray(map.does),
      feels: cleanArray(map.feels),
      pains: cleanArray(map.pains),
      gains: cleanArray(map.gains),
    }));

    // If no maps generated, create a default synthesized one
    if (empathyMaps.length === 0) {
      empathyMaps.push({
        id: 'empathy-map-1',
        segmentName: documentAnalysis.targetedUser.title || 'Primary Research Cohort',
        description: documentAnalysis.targetedUser.summary || 'Synthesized archetype grounded in uploaded documentation.',
        contributingAgentNames: documentAnalysis.interviewersAndParticipants.participants.map((p: any) => p.name).slice(0, 5),
        contributingAgentIds: [],
        says: documentAnalysis.researchScope.keyFindings.slice(0, 4),
        thinks: documentAnalysis.targetedUser.coreNeeds.slice(0, 4),
        does: ['Engages with domain workflows', 'Evaluates productivity tools'],
        feels: ['Eager for streamlined workflow', 'Cautious of implementation complexity'],
        pains: documentAnalysis.targetedUser.currentFrustrations.slice(0, 4),
        gains: documentAnalysis.targetedUser.coreNeeds.slice(0, 4),
      });
    }

    // ── Save to DB if simulationId is provided ──────────────────────────
    let createdPersonas: any[] = [];
    if (simulationId && UUID_REGEX.test(simulationId)) {
      try {
        const simulation = await prisma.simulation.findUnique({
          where: { id: simulationId },
          include: { session: true },
        });

        if (simulation) {
          // Clear previous clusters for this simulation to avoid duplicate segments
          await prisma.cluster.deleteMany({
            where: { simulationId: simulation.id },
          });

          for (const [idx, map] of empathyMaps.entries()) {
            // 1. Create Cluster
            const cluster = await prisma.cluster.create({
              data: {
                simulationId: simulation.id,
                title: map.segmentName,
                summary: map.description,
                size: Math.max(map.contributingAgentNames.length || 5, 5),
                emotionalTone: {
                  frustration: 0.5,
                  confidence: 0.8,
                  engagement: 0.9,
                },
                keyPatterns: map.thinks.slice(0, 4),
                conflicts: map.pains.slice(0, 4),
              },
            });

            // 2. Create Cluster Quotes
            if (map.says.length > 0) {
              await prisma.clusterQuote.createMany({
                data: map.says.map((q) => ({
                  clusterId: cluster.id,
                  quote: q,
                })),
              });
            }

            // 3. Create Persona
            const participantObj = documentAnalysis.interviewersAndParticipants.participants[idx];
            const personaName =
              participantObj?.name ||
              map.contributingAgentNames[0] ||
              (idx === 0 ? 'Primary Archetype' : 'Secondary Archetype');
            const personaRole = participantObj?.role || map.segmentName;

            const persona = await prisma.persona.create({
              data: {
                sessionId: simulation.sessionId,
                name: personaName,
                archetype: map.segmentName,
                role: personaRole,
                background: map.description,
                goals: map.gains,
                frustrations: map.pains,
                responsibilities: map.does,
                empathyMap: {
                  says: map.says,
                  thinks: map.thinks,
                  does: map.does,
                  feels: map.feels,
                  pains: map.pains,
                  gains: map.gains,
                },
                status: 'active',
              },
            });

            createdPersonas.push(persona);

            // 4. Link SimulationAgent
            await prisma.simulationAgent.create({
              data: {
                simulationId: simulation.id,
                personaId: persona.id,
                role: 'participant',
                isActive: true,
              },
            });

            // 5. Link ClusterAgent
            await prisma.clusterAgent.create({
              data: {
                clusterId: cluster.id,
                agentId: persona.id,
              },
            });
          }

          // Update simulation featureInput to store research context
          await prisma.simulation.update({
            where: { id: simulation.id },
            data: {
              featureInput: {
                ...(typeof simulation.featureInput === 'object' && simulation.featureInput !== null
                  ? (simulation.featureInput as Record<string, any>)
                  : {}),
                isDirectData: true,
                dataSource: 'upload',
                uploadedFileName: fileName,
                targetedUser: documentAnalysis.targetedUser,
                researchObjective: documentAnalysis.researchScope.objective,
              },
            },
          });
        }
      } catch (dbErr) {
        console.warn('[FROM-DOC] DB persistence warning:', dbErr);
      }
    }

    return NextResponse.json({
      success: true,
      fileName,
      documentAnalysis,
      empathyMaps,
      personas: createdPersonas,
    });
  } catch (error: any) {
    console.error('[FROM-DOC] Processing error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to analyze research document' },
      { status: 500 }
    );
  }
}
