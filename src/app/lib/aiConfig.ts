import { NextRequest } from 'next/server';

export interface AIResolvedConfig {
  apiKey: string;
  model: string;
  endpoint: string;
  isCustom: boolean;
  provider: 'openrouter' | 'openai';
}

/**
 * Resolves the effective AI API key and model from:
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

  const defaultKey = process.env.OPENROUTER_API_KEY || '';
  const defaultModel = process.env.OPENROUTER_MODEL || 'openai/gpt-oss-120b';

  const hasValidCustomKey = Boolean(userKey && userKey.length > 5);
  const finalKey = hasValidCustomKey ? (userKey as string) : defaultKey;
  const isCustom = Boolean(hasValidCustomKey && userKey !== defaultKey);

  // Auto-detect provider:
  // OpenAI direct if starts with sk-proj- or standard sk- (not sk-or- or sk-ant-), or explicitly 'openai'
  const isOpenAIDirect =
    finalKey.startsWith('sk-proj-') ||
    (finalKey.startsWith('sk-') && !finalKey.startsWith('sk-or-') && !finalKey.startsWith('sk-ant-')) ||
    bodyConfig?.provider === 'openai';

  const endpoint = isOpenAIDirect
    ? 'https://api.openai.com/v1/chat/completions'
    : 'https://openrouter.ai/api/v1/chat/completions';

  let finalModel = userModel || defaultModel;
  // If user has an OpenAI direct key, OpenAI does not accept OpenRouter slugs with "/"
  if (isOpenAIDirect && (finalModel.includes('/') || finalModel === 'openai/gpt-oss-120b')) {
    finalModel = 'gpt-4o-mini';
  }

  return {
    apiKey: finalKey,
    model: finalModel,
    endpoint,
    isCustom,
    provider: isOpenAIDirect ? 'openai' : 'openrouter',
  };
}
