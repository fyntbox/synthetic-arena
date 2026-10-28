import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { apiKey, provider: requestedProvider } = await req.json();

    if (!apiKey || typeof apiKey !== 'string' || apiKey.trim().length < 5) {
      return NextResponse.json(
        { valid: false, error: 'API key is too short or missing.' },
        { status: 400 }
      );
    }

    const key = apiKey.trim().replace(/^["']|["']$/g, '');

    // 1. OpenRouter verification
    if (requestedProvider === 'openrouter' || (!requestedProvider && key.startsWith('sk-or-'))) {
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
    if (
      requestedProvider === 'openai' ||
      (!requestedProvider &&
        (key.startsWith('sk-proj-') ||
          (key.startsWith('sk-') && !key.startsWith('sk-ant-') && !key.startsWith('sk-or-'))))
    ) {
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

    // 3. Anthropic Claude verification
    if (requestedProvider === 'anthropic' || (!requestedProvider && key.startsWith('sk-ant-'))) {
      const anthropicRes = await fetch('https://api.anthropic.com/v1/models', {
        headers: {
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
        },
      });

      if (anthropicRes.ok) {
        return NextResponse.json({
          valid: true,
          provider: 'Anthropic (Claude)',
          label: 'Claude API Key',
        });
      }

      const err = await anthropicRes.json().catch(() => ({}));
      return NextResponse.json({
        valid: false,
        error: err?.error?.message || `Invalid Anthropic API key (HTTP ${anthropicRes.status})`,
      });
    }

    // 4. Google Gemini verification
    if (requestedProvider === 'gemini' || (!requestedProvider && key.startsWith('AIza'))) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`
      );

      if (geminiRes.ok) {
        return NextResponse.json({
          valid: true,
          provider: 'Google Gemini',
          label: 'Gemini API Key',
        });
      }

      const err = await geminiRes.json().catch(() => ({}));
      return NextResponse.json({
        valid: false,
        error: err?.error?.message || `Invalid Google Gemini API key (HTTP ${geminiRes.status})`,
      });
    }

    // 5. Fallback auto-detection against all 4 providers if prefix was non-standard
    // A. OpenRouter
    const fallbackOR = await fetch('https://openrouter.ai/api/v1/auth/key', {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (fallbackOR.ok) {
      const data = await fallbackOR.json();
      return NextResponse.json({
        valid: true,
        provider: 'OpenRouter',
        label: data?.data?.label || 'API Key',
        usage: data?.data?.usage ?? 0,
      });
    }

    // B. OpenAI
    const fallbackOA = await fetch('https://api.openai.com/v1/models', {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (fallbackOA.ok) {
      return NextResponse.json({
        valid: true,
        provider: 'OpenAI',
        label: 'OpenAI Key',
      });
    }

    // C. Anthropic
    const fallbackAnt = await fetch('https://api.anthropic.com/v1/models', {
      headers: {
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
    });
    if (fallbackAnt.ok) {
      return NextResponse.json({
        valid: true,
        provider: 'Anthropic (Claude)',
        label: 'Claude API Key',
      });
    }

    // D. Gemini
    const fallbackGem = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`
    );
    if (fallbackGem.ok) {
      return NextResponse.json({
        valid: true,
        provider: 'Google Gemini',
        label: 'Gemini Key',
      });
    }

    return NextResponse.json({
      valid: false,
      error: 'Unrecognized API key format or invalid key. Please check your OpenRouter (sk-or-v1-...), OpenAI (sk-...), Claude (sk-ant-...), or Gemini (AIza...) key.',
    });
  } catch (err: any) {
    console.error('[AI_VERIFY_KEY]', err);
    return NextResponse.json(
      { valid: false, error: err.message || 'Failed to verify API key' },
      { status: 500 }
    );
  }
}
