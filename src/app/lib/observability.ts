/**
 * Observability Module
 *
 * Provides high-level logging and usage tracking helpers that wrap
 * the database-extended functions. Designed to be called fire-and-forget
 * from API routes — failures are logged but never throw.
 *
 * Features:
 *   - LLM request/response logging with latency
 *   - Token & cost tracking from OpenRouter response metadata
 *   - Error event logging
 *   - Moderation flag logging
 */

import {
  createLog,
  recordUsage,
  LogEvent,
} from './database-extended';
import { redactPII } from './moderation';

// ============================================
// LLM Call Tracking
// ============================================

/**
 * Logs an LLM request event (call this BEFORE the fetch).
 * Returns a timer function that, when called with the response,
 * logs the response event + usage data.
 *
 * @example
 *   const tracker = startLLMTracking('chat', { sessionId, model });
 *   const response = await fetch(...);
 *   const data = await response.json();
 *   tracker.complete(data);
 */
export function startLLMTracking(
  endpoint: string,
  options: {
    sessionId?: string;
    simulationId?: string;
    model: string;
    promptVersionId?: string;
  }
) {
  const startTime = Date.now();

  // Fire-and-forget: log the request event
  createLog('llm_request', {
    endpoint,
    model: options.model,
  }, {
    sessionId: options.sessionId,
    simulationId: options.simulationId,
    promptVersionId: options.promptVersionId,
  }).catch(() => {}); // Silently ignore DB errors

  return {
    /**
     * Call this after receiving the LLM response.
     * Logs response event + records usage data from OpenRouter metadata.
     */
    complete(responseData: Record<string, unknown>) {
      const latencyMs = Date.now() - startTime;

      // Extract usage from OpenRouter response
      const usage = responseData?.usage as {
        prompt_tokens?: number;
        completion_tokens?: number;
        total_tokens?: number;
      } | undefined;

      const inputTokens = usage?.prompt_tokens || 0;
      const outputTokens = usage?.completion_tokens || 0;
      const totalTokens = usage?.total_tokens || inputTokens + outputTokens;

      // Estimate cost (rough heuristic — will vary by model)
      const estimatedCost = estimateTokenCost(options.model, inputTokens, outputTokens);

      // Log response event (fire-and-forget)
      createLog('llm_response', {
        endpoint,
        model: options.model,
        inputTokens,
        outputTokens,
        totalTokens,
        latencyMs,
      }, {
        sessionId: options.sessionId,
        simulationId: options.simulationId,
        latencyMs,
        promptVersionId: options.promptVersionId,
      }).catch(() => {});

      // Record usage (fire-and-forget)
      recordUsage(options.model, inputTokens, outputTokens, estimatedCost, {
        sessionId: options.sessionId,
        simulationId: options.simulationId,
        endpoint,
      }).catch(() => {});
    },

    /**
     * Call this if the LLM call fails.
     */
    error(errorMessage: string) {
      const latencyMs = Date.now() - startTime;

      createLog('error', {
        endpoint,
        model: options.model,
        error: errorMessage,
        latencyMs,
      }, {
        sessionId: options.sessionId,
        simulationId: options.simulationId,
        latencyMs,
      }).catch(() => {});
    },
  };
}

// ============================================
// Event Logging Helpers
// ============================================

/**
 * Logs a moderation flag event.
 */
export function logModerationFlag(
  input: string,
  reason: string,
  sessionId?: string
): void {
  // Redact PII from the logged input
  const safeInput = redactPII(input).slice(0, 200);

  createLog('moderation_flag', {
    input: safeInput,
    reason,
  }, {
    sessionId,
  }).catch(() => {});
}

/**
 * Logs a memory extraction event.
 */
export function logMemoryExtraction(
  personaId: string,
  personaName: string,
  memoryCategoriesCount: number,
  sessionId?: string
): void {
  createLog('memory_extraction', {
    personaId,
    personaName,
    categoriesExtracted: memoryCategoriesCount,
  }, {
    sessionId,
  }).catch(() => {});
}

/**
 * Logs an insight generation event.
 */
export function logInsightGeneration(
  sessionId: string,
  overallConfidence: number,
  itemCount: number
): void {
  createLog('insight_generation', {
    overallConfidence,
    insightItemCount: itemCount,
  }, {
    sessionId,
  }).catch(() => {});
}

/**
 * Logs an evaluation event.
 */
export function logEvaluation(
  simulationId: string,
  overallScore: number,
  sessionId?: string
): void {
  createLog('evaluation', {
    simulationId,
    overallScore,
  }, {
    sessionId,
  }).catch(() => {});
}

/**
 * Logs a generic error event.
 */
export function logError(
  endpoint: string,
  error: string,
  sessionId?: string
): void {
  createLog('error' as LogEvent, {
    endpoint,
    error,
  }, {
    sessionId,
  }).catch(() => {});
}

// ============================================
// Cost Estimation
// ============================================

/**
 * Rough token cost estimates per model (USD per 1M tokens).
 * These are approximate — actual costs depend on the provider.
 */
const MODEL_COSTS: Record<string, { input: number; output: number }> = {
  'meta-llama/llama-3.1-8b-instruct:free': { input: 0, output: 0 },
  'openai/gpt-4o-mini': { input: 0.15, output: 0.60 },
  'openai/gpt-4o': { input: 2.50, output: 10.00 },
  'google/gemini-2.0-flash-001': { input: 0.10, output: 0.40 },
  'anthropic/claude-3.5-sonnet': { input: 3.00, output: 15.00 },
};

/**
 * Estimates the cost of an LLM call based on token counts and model.
 * Returns cost in USD.
 */
function estimateTokenCost(model: string, inputTokens: number, outputTokens: number): number {
  const costs = MODEL_COSTS[model];
  if (!costs) return 0; // Unknown model — don't estimate

  const inputCost = (inputTokens / 1_000_000) * costs.input;
  const outputCost = (outputTokens / 1_000_000) * costs.output;
  return Math.round((inputCost + outputCost) * 1_000_000) / 1_000_000; // 6 decimal places
}
