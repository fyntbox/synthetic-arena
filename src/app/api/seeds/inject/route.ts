import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { seeds } = await req.json();
    if (!seeds || !Array.isArray(seeds)) {
      return NextResponse.json({ error: 'Seeds array is required' }, { status: 400 });
    }

    // Prepare the injection string
    const injectionPrompt = `
Real-world signals:
${seeds.map(s => `- ${s.content}`).join('\n')}

Use as background context. Do not treat as facts, but use as guidance for behavioral patterns.
`;

    return NextResponse.json({ success: true, data: { injectionPrompt } });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
