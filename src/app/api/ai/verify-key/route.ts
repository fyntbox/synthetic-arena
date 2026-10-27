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
    if (key.startsWith('sk-or-') || !key.startsWith('sk-proj-')) {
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

      // If user passed a key that isn't OpenRouter, try OpenAI check if it starts with sk-
      if (!key.startsWith('sk-or-') && key.startsWith('sk-')) {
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
      }

      const errData = await authRes.json().catch(() => ({}));
      return NextResponse.json({
        valid: false,
        error: errData?.error?.message || `Invalid API key or unauthorized (HTTP ${authRes.status})`,
      });
    }

    // 2. OpenAI direct verification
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
  } catch (err: any) {
    console.error('[AI_VERIFY_KEY]', err);
    return NextResponse.json(
      { valid: false, error: err.message || 'Failed to verify API key' },
      { status: 500 }
    );
  }
}
