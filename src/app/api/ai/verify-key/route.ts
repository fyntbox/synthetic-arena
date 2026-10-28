import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { apiKey, model } = await req.json();

    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length < 5) {
      return NextResponse.json(
        { valid: false, error: 'API key is too short or missing.' },
        { status: 400 }
      );
    }

    const key = apiKey.trim();

    // 1. OpenRouter verification
    if (key.startsWith('sk-or-')) {
      const authRes = await fetch('https://openrouter.ai/api/v1/auth/key', {
        headers: { Authorization: `Bearer ${key}` },
      });

      if (authRes.ok) {
        const data = await authRes.json();
        return NextResponse.json({
          valid: true,
          provider: 'OpenRouter',
          label: data?.data?.label || 'OpenRouter Key',
          usage: data?.data?.usage ?? 0,
          limit: data?.data?.limit ?? null,
        });
      }

      const errData = await authRes.json().catch(() => ({}));
      return NextResponse.json({
        valid: false,
        error: errData?.error?.message || `Invalid OpenRouter API key (HTTP ${authRes.status})`,
      });
    }

    // 2. OpenAI direct verification
    if (key.startsWith('sk-proj-') || (key.startsWith('sk-') && !key.startsWith('sk-ant-'))) {
      const openaiRes = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${key}` },
      });

      if (openaiRes.ok) {
        return NextResponse.json({
          valid: true,
          provider: 'OpenAI',
          label: 'OpenAI Direct Key',
        });
      }

      const err = await openaiRes.json().catch(() => ({}));
      return NextResponse.json({
        valid: false,
        error: err?.error?.message || `Invalid OpenAI API key (HTTP ${openaiRes.status})`,
      });
    }

    // 3. Anthropic direct notice
    if (key.startsWith('sk-ant-')) {
      return NextResponse.json({
        valid: false,
        error: 'Anthropic Direct keys are not natively routed. Please use an OpenRouter key (sk-or-v1-...) to access Claude 3.5 Sonnet and other models together.',
      });
    }

    // 4. Google Gemini direct notice
    if (key.startsWith('AIzaSy')) {
      return NextResponse.json({
        valid: false,
        error: 'Google Gemini Direct keys are not natively routed. Please use an OpenRouter key (sk-or-v1-...) to access Gemini 2.0 Flash alongside other models.',
      });
    }

    // 5. Fallback generic verification
    const authRes = await fetch('https://openrouter.ai/api/v1/auth/key', {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (authRes.ok) {
      const data = await authRes.json();
      return NextResponse.json({
        valid: true,
        provider: 'OpenRouter',
        label: data?.data?.label || 'API Key',
        usage: data?.data?.usage ?? 0,
      });
    }

    return NextResponse.json({
      valid: false,
      error: 'Unrecognized API key format. Please enter an OpenRouter (sk-or-v1-...) or OpenAI (sk-...) key.',
    });
  } catch (err: any) {
    console.error('[AI_VERIFY_KEY]', err);
    return NextResponse.json(
      { valid: false, error: err.message || 'Failed to verify API key' },
      { status: 500 }
    );
  }
}
