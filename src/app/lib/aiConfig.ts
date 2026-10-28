import { NextRequest } from 'next/server';

export interface AIResolvedConfig {
  apiKey: string;
  model: string;
  endpoint: string;
  isCustom: boolean;
  provider: 'openrouter';
}

/**
 * Resolves the effective OpenRouter API key and model from:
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

  const endpoint = 'https://openrouter.ai/api/v1/chat/completions';
  const finalModel = userModel || defaultModel;

  return {
    apiKey: finalKey,
    model: finalModel,
    endpoint,
    isCustom,
    provider: 'openrouter',
  };
}
