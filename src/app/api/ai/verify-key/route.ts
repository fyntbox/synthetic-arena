import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { apiKey } = await req.json();

    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length < 5) {
      return NextResponse.json(
        { valid: false, error: 'API key is too short or missing.' },
        { status: 400 }
      );
    }

    const key = apiKey.trim().replace(/^["']|["']$/g, '');

    // 1. Direct OpenAI key notice (OpenAI direct API is removed; only OpenRouter is supported)
    if (key.startsWith('sk-proj-') || (key.startsWith('sk-') && !key.startsWith('sk-or-') && !key.startsWith('sk-ant-'))) {
      return NextResponse.json({
        valid: false,
        error: 'Direct OpenAI keys are not supported. This application exclusively uses OpenRouter. Please enter an OpenRouter API key (sk-or-v1-...) to access OpenAI, Claude, Gemini, and open-source models.',
      });
    }

    // 2. Anthropic direct notice
    if (key.startsWith('sk-ant-')) {
      return NextResponse.json({
        valid: false,
        error: 'Anthropic direct keys are not supported. Please use an OpenRouter API key (sk-or-v1-...) to access Claude models.',
      });
    }

    // 3. Google Gemini direct notice
    if (key.startsWith('AIzaSy')) {
      return NextResponse.json({
        valid: false,
        error: 'Google Gemini direct keys are not supported. Please use an OpenRouter API key (sk-or-v1-...) to access Gemini models.',
      });
    }

    // 4. OpenRouter verification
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
    const message = errData?.error?.message;
    return NextResponse.json({
      valid: false,
      error: message || `Invalid OpenRouter API key (HTTP ${authRes.status}). Please enter a valid OpenRouter key starting with sk-or-v1-.`,
    });
  } catch (err: any) {
    console.error('[AI_VERIFY_KEY]', err);
    return NextResponse.json(
      { valid: false, error: err.message || 'Failed to verify API key' },
      { status: 500 }
    );
  }
}
