/**
 * Client-side management of user's custom AI API Key and model.
 * Supports OpenRouter, OpenAI, Anthropic (Claude), and Google Gemini.
 * Synchronizes with both localStorage and document.cookie so that
 * all client and server requests automatically carry the key.
 */

export const AI_KEY_STORAGE = 'sa-user-api-key';
export const AI_MODEL_STORAGE = 'sa-user-ai-model';
export const AI_KEY_COOKIE = 'sa_user_api_key';
export const AI_MODEL_COOKIE = 'sa_user_ai_model';

export type AIProviderType = 'openrouter' | 'openai' | 'anthropic' | 'gemini' | 'unknown';

/**
 * Automatically inspects the key prefix to identify the AI provider.
 * - OpenRouter: sk-or-v1-... or sk-or-...
 * - Anthropic (Claude): sk-ant-...
 * - Google Gemini: AIzaSy...
 * - OpenAI: sk-proj-... or sk-... (excluding sk-ant- and sk-or-)
 */
export function detectAIProvider(key: string): AIProviderType {
  const trimmed = key.trim().replace(/^["']|["']$/g, '');
  if (!trimmed) return 'unknown';

  if (trimmed.startsWith('sk-or-v1-') || trimmed.startsWith('sk-or-')) {
    return 'openrouter';
  }
  if (trimmed.startsWith('sk-ant-')) {
    return 'anthropic';
  }
  if (trimmed.startsWith('AIza')) {
    return 'gemini';
  }
  if (trimmed.startsWith('sk-proj-') || (trimmed.startsWith('sk-') && !trimmed.startsWith('sk-ant-') && !trimmed.startsWith('sk-or-'))) {
    return 'openai';
  }
  return 'unknown';
}

export function getUserAIKey(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(AI_KEY_STORAGE) || '';
}

export function getUserAIModel(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(AI_MODEL_STORAGE) || '';
}

export function setUserAIKey(key: string, model?: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = key.trim().replace(/^["']|["']$/g, '');
  if (trimmed) {
    localStorage.setItem(AI_KEY_STORAGE, trimmed);
    document.cookie = `${AI_KEY_COOKIE}=${encodeURIComponent(trimmed)}; path=/; max-age=31536000; SameSite=Lax`;
  } else {
    clearUserAIKey();
  }

  if (model !== undefined) {
    const trimmedModel = model.trim();
    if (trimmedModel) {
      localStorage.setItem(AI_MODEL_STORAGE, trimmedModel);
      document.cookie = `${AI_MODEL_COOKIE}=${encodeURIComponent(trimmedModel)}; path=/; max-age=31536000; SameSite=Lax`;
    } else {
      localStorage.removeItem(AI_MODEL_STORAGE);
      document.cookie = `${AI_MODEL_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
    }
  }

  // Dispatch custom event so reactive UI immediately updates
  window.dispatchEvent(new Event('sa-ai-key-changed'));
}

export function clearUserAIKey(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(AI_KEY_STORAGE);
  localStorage.removeItem(AI_MODEL_STORAGE);
  document.cookie = `${AI_KEY_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  document.cookie = `${AI_MODEL_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  window.dispatchEvent(new Event('sa-ai-key-changed'));
}

/**
 * Automatically patches window.fetch in the browser to inject
 * 'x-user-api-key' and 'x-user-ai-model' headers on any /api/* calls.
 */
export function initFetchKeyInterceptor(): void {
  if (typeof window === 'undefined') return;
  const win = window as any;
  if (win.__saFetchIntercepted) return;
  win.__saFetchIntercepted = true;

  const originalFetch = window.fetch;
  window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
    const key = localStorage.getItem(AI_KEY_STORAGE);
    const model = localStorage.getItem(AI_MODEL_STORAGE);

    const isApiCall =
      (typeof input === 'string' && input.startsWith('/api/')) ||
      (input instanceof Request && input.url.includes('/api/')) ||
      (input instanceof URL && input.pathname.startsWith('/api/'));

    if (isApiCall && key) {
      const headers = new Headers(init?.headers || (input instanceof Request ? input.headers : {}));
      if (!headers.has('x-user-api-key')) {
        headers.set('x-user-api-key', key);
      }
      if (model && !headers.has('x-user-ai-model')) {
        headers.set('x-user-ai-model', model);
      }

      return originalFetch(input, {
        ...init,
        headers,
      });
    }

    return originalFetch(input, init);
  };
}
