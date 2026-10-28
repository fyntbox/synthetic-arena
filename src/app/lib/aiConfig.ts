import { NextRequest } from 'next/server';

export interface AIResolvedConfig {
  apiKey: string;
  model: string;
  endpoint: string;
  isCustom: boolean;
  provider: 'openrouter' | 'openai' | 'anthropic' | 'gemini';
}

/**
 * Resolves the effective AI API key, provider, and model from:
 * 1. Request header: 'x-user-api-key'
 * 2. Request cookie: 'sa_user_api_key'
 * 3. Request body: body.apiKey
 * 4. Fallback: process.env.OPENROUTER_API_KEY
 */
export function getEffectiveAIConfig(
  req?: NextRequest | Request,
  bodyConfig?: { apiKey?: string; model?: string; provider?: string }
): AIResolvedConfig {
  let userKey = bodyConfig?.apiKey?.trim();
  let userModel = bodyConfig?.model?.trim();

  if (req) {
    // 1. Check headers
    if (!userKey && 'headers' in req) {
      const headerKey = req.headers.get('x-user-api-key');
      if (headerKey && headerKey.trim().length > 5) {
        userKey = headerKey.trim();
      }
      const headerModel = req.headers.get('x-user-ai-model');
      if (!userModel && headerModel?.trim()) {
        userModel = headerModel.trim();
      }
    }

    // 2. Check cookies (for NextRequest or standard cookie header)
    if (!userKey) {
      if ('cookies' in req && typeof (req as NextRequest).cookies?.get === 'function') {
        const cookieVal = (req as NextRequest).cookies.get('sa_user_api_key')?.value;
        if (cookieVal && cookieVal.trim().length > 5) {
          userKey = decodeURIComponent(cookieVal.trim());
        }
        const cookieModel = (req as NextRequest).cookies.get('sa_user_ai_model')?.value;
        if (!userModel && cookieModel?.trim()) {
          userModel = decodeURIComponent(cookieModel.trim());
        }
      } else if ('headers' in req) {
        const rawCookies = req.headers.get('cookie') || '';
        const match = rawCookies.match(/(?:^|;\s*)sa_user_api_key=([^;]+)/);
        if (match && match[1]) {
          userKey = decodeURIComponent(match[1].trim());
        }
        const modelMatch = rawCookies.match(/(?:^|;\s*)sa_user_ai_model=([^;]+)/);
        if (!userModel && modelMatch && modelMatch[1]) {
          userModel = decodeURIComponent(modelMatch[1].trim());
        }
      }
    }
  }

  // Strip enclosing quotes if present (e.g. from pasted env values)
  if (userKey) {
    userKey = userKey.replace(/^["']|["']$/g, '').trim();
  }

  const defaultKey = (process.env.OPENROUTER_API_KEY || '').replace(/^["']|["']$/g, '').trim();
  const defaultModel = process.env.OPENROUTER_MODEL || 'openai/gpt-oss-120b';

  const hasValidCustomKey = Boolean(userKey && userKey.length > 5);
  const finalKey = hasValidCustomKey ? (userKey as string) : defaultKey;
  const isCustom = Boolean(hasValidCustomKey && userKey !== defaultKey);

  // Auto-detect provider
  let provider: 'openrouter' | 'openai' | 'anthropic' | 'gemini' = 'openrouter';
  if (bodyConfig?.provider && ['openrouter', 'openai', 'anthropic', 'gemini'].includes(bodyConfig.provider as any)) {
    provider = bodyConfig.provider as any;
  } else if (finalKey.startsWith('sk-ant-')) {
    provider = 'anthropic';
  } else if (finalKey.startsWith('AIza')) {
    provider = 'gemini';
  } else if (finalKey.startsWith('sk-proj-') || (finalKey.startsWith('sk-') && !finalKey.startsWith('sk-or-'))) {
    provider = 'openai';
  } else {
    provider = 'openrouter';
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  let endpoint = 'https://openrouter.ai/api/v1/chat/completions';
  if (provider === 'openai') {
    endpoint = 'https://api.openai.com/v1/chat/completions';
  } else if (provider === 'gemini') {
    endpoint = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
  } else if (provider === 'anthropic') {
    endpoint = `${appUrl}/api/ai/anthropic-compat`;
  }

  // Model selection and normalization per provider
  let finalModel = userModel || '';
  if (provider === 'openai') {
    if (!finalModel || finalModel.includes('/') || finalModel.startsWith('claude') || finalModel.startsWith('gemini')) {
      finalModel = 'gpt-4o';
    }
  } else if (provider === 'anthropic') {
    if (!finalModel || finalModel.includes('/') || finalModel.startsWith('gpt') || finalModel.startsWith('gemini')) {
      finalModel = 'claude-3-7-sonnet-20250219';
    }
  } else if (provider === 'gemini') {
    if (!finalModel || finalModel.includes('/') || finalModel.startsWith('gpt') || finalModel.startsWith('claude')) {
      finalModel = 'gemini-2.0-flash';
    }
  } else {
    // OpenRouter
    if (!finalModel) {
      finalModel = defaultModel;
    }
  }

  return {
    apiKey: finalKey,
    model: finalModel,
    endpoint,
    isCustom,
    provider,
  };
}

/**
 * Direct in-process execution helper for AI completions.
 * Transparently supports OpenRouter, OpenAI, Google Gemini, and Anthropic Claude.
 */
export async function callAIChatCompletion(
  config: AIResolvedConfig,
  payload: {
    messages: Array<{ role: string; content: string }>;
    temperature?: number;
    max_tokens?: number;
    response_format?: any;
    system?: string;
  }
): Promise<{ content: string; raw: any }> {
  const { messages, temperature = 0.3, max_tokens = 4000, response_format, system } = payload;

  // Direct in-process call for Anthropic
  if (config.provider === 'anthropic') {
    let systemPrompt = system || '';
    const anthropicMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [];

    for (const m of messages) {
      if (m.role === 'system') {
        systemPrompt += (systemPrompt ? '\n\n' : '') + m.content;
      } else if (m.role === 'user' || m.role === 'assistant') {
        anthropicMessages.push({ role: m.role, content: m.content });
      }
    }

    if (anthropicMessages.length === 0) {
      anthropicMessages.push({ role: 'user', content: systemPrompt || 'Proceed' });
    }

    const bodyPayload: any = {
      model: config.model || 'claude-3-7-sonnet-20250219',
      messages: anthropicMessages,
      max_tokens,
      temperature: Math.min(Math.max(temperature, 0), 1),
    };
    if (systemPrompt) {
      bodyPayload.system = systemPrompt;
    }

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify(bodyPayload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || `Anthropic API error: ${res.status}`);
    }

    const data = await res.json();
    const content = data.content?.[0]?.text || '';
    return { content: content.trim(), raw: data };
  }

  // Standard OpenAI-compatible call (OpenRouter, OpenAI, Google Gemini)
  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.apiKey}`,
    'Content-Type': 'application/json',
  };
  if (config.provider === 'openrouter') {
    headers['HTTP-Referer'] = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    headers['X-Title'] = 'Synex Flow';
  }

  const allMessages = [...messages];
  if (system && !allMessages.some((m) => m.role === 'system')) {
    allMessages.unshift({ role: 'system', content: system });
  }

  const bodyData: any = {
    model: config.model,
    messages: allMessages,
    temperature,
    max_tokens,
  };
  if (response_format) {
    bodyData.response_format = response_format;
  }

  const response = await fetch(config.endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(bodyData),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.error?.message || `AI API error: ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || '';
  return { content: content.trim(), raw: data };
}
