import { NextRequest, NextResponse } from 'next/server';

/**
 * Universal OpenAI-compatible translation endpoint for direct Anthropic Claude API keys.
 * Allows standard OpenAI-format chat completion requests to transparently call
 * Anthropic's Messages API (https://api.anthropic.com/v1/messages).
 */
export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const xApiKey = req.headers.get('x-api-key') || '';
    const apiKey = (xApiKey || authHeader.replace(/^Bearer\s+/i, '')).trim();

    if (!apiKey) {
      return NextResponse.json({ error: 'Missing Anthropic API key' }, { status: 401 });
    }

    const body = await req.json();
    const { model, messages, temperature = 0.7, max_tokens = 4000 } = body;

    // Separate system messages from conversational messages
    let systemPrompt = '';
    const anthropicMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [];

    for (const m of messages || []) {
      if (m.role === 'system') {
        systemPrompt += (systemPrompt ? '\n\n' : '') + (typeof m.content === 'string' ? m.content : JSON.stringify(m.content));
      } else if (m.role === 'user' || m.role === 'assistant') {
        anthropicMessages.push({
          role: m.role,
          content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content),
        });
      }
    }

    // Anthropic requires at least 1 user message
    if (anthropicMessages.length === 0) {
      anthropicMessages.push({ role: 'user', content: systemPrompt || 'Proceed' });
    }

    const payload: any = {
      model: model || 'claude-3-7-sonnet-20250219',
      messages: anthropicMessages,
      max_tokens: max_tokens || 4000,
      temperature: Math.min(Math.max(temperature, 0), 1),
    };
    if (systemPrompt) {
      payload.system = systemPrompt;
    }

    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!anthropicRes.ok) {
      const err = await anthropicRes.json().catch(() => ({}));
      return NextResponse.json(
        { error: err?.error?.message || `Anthropic API error (HTTP ${anthropicRes.status})` },
        { status: anthropicRes.status }
      );
    }

    const data = await anthropicRes.json();
    const text = data.content?.[0]?.text || '';

    // Return in standard OpenAI format so all existing routes work seamlessly
    return NextResponse.json({
      id: data.id,
      object: 'chat.completion',
      choices: [
        {
          index: 0,
          message: {
            role: 'assistant',
            content: text,
          },
          finish_reason: data.stop_reason || 'stop',
        },
      ],
      usage: {
        prompt_tokens: data.usage?.input_tokens || 0,
        completion_tokens: data.usage?.output_tokens || 0,
        total_tokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
      },
    });
  } catch (err: any) {
    console.error('[ANTHROPIC_COMPAT]', err);
    return NextResponse.json({ error: err.message || 'Anthropic proxy error' }, { status: 500 });
  }
}

