import type { ModelPricing, TokenUsage } from "./types.js";

/**
 * Fallback USD pricing per 1M tokens used only when an adapter CLI
 * does not natively report exact USD cost.
 * Can be overridden per-suite via `pricing:` in agent-ablate.yaml.
 */
export const DEFAULT_MODEL_PRICING: Record<string, ModelPricing> = {
  // Anthropic Claude (Opus 4.5+ / 5.x billed at $5/$0.50/$25 per 1M; Opus 4.0/4.1 at $15/$1.50/$75)
  "claude-opus-5": { inputPerMillion: 5, cachedInputPerMillion: 0.5, outputPerMillion: 25 },
  "claude-opus-4-6": { inputPerMillion: 5, cachedInputPerMillion: 0.5, outputPerMillion: 25 },
  "claude-opus-4-5": { inputPerMillion: 5, cachedInputPerMillion: 0.5, outputPerMillion: 25 },
  "claude-opus-4-1": { inputPerMillion: 15, cachedInputPerMillion: 1.5, outputPerMillion: 75 },
  "claude-opus-4-0": { inputPerMillion: 15, cachedInputPerMillion: 1.5, outputPerMillion: 75 },
  "claude-opus-4": { inputPerMillion: 15, cachedInputPerMillion: 1.5, outputPerMillion: 75 },
  "claude-sonnet-4": { inputPerMillion: 3, cachedInputPerMillion: 0.3, outputPerMillion: 15 },
  "claude-haiku-4": { inputPerMillion: 0.8, cachedInputPerMillion: 0.08, outputPerMillion: 4 },
  opus: { inputPerMillion: 5, cachedInputPerMillion: 0.5, outputPerMillion: 25 },
  sonnet: { inputPerMillion: 3, cachedInputPerMillion: 0.3, outputPerMillion: 15 },
  haiku: { inputPerMillion: 0.8, cachedInputPerMillion: 0.08, outputPerMillion: 4 },

  // OpenAI / Codex
  "gpt-5": { inputPerMillion: 1.25, cachedInputPerMillion: 0.125, outputPerMillion: 10 },
  "gpt-5-codex": { inputPerMillion: 1.25, cachedInputPerMillion: 0.125, outputPerMillion: 10 },
  "gpt-5-mini": { inputPerMillion: 0.25, cachedInputPerMillion: 0.025, outputPerMillion: 2 },
  "codex-mini": { inputPerMillion: 1.5, cachedInputPerMillion: 0.375, outputPerMillion: 6 },
  "o3": { inputPerMillion: 2, cachedInputPerMillion: 0.5, outputPerMillion: 8 },
  "o4-mini": { inputPerMillion: 1.1, cachedInputPerMillion: 0.275, outputPerMillion: 4.4 },
  "gpt-4.1": { inputPerMillion: 2, cachedInputPerMillion: 0.5, outputPerMillion: 8 },
};

export function lookupModelPricing(
  model: string | undefined,
  customPricing: Record<string, ModelPricing> = {},
): ModelPricing | null {
  if (!model) return null;
  const normalized = model.trim().toLowerCase();
  const table: Record<string, ModelPricing> = {
    ...DEFAULT_MODEL_PRICING,
    ...Object.fromEntries(
      Object.entries(customPricing).map(([k, v]) => [k.trim().toLowerCase(), v]),
    ),
  };

  if (table[normalized]) return table[normalized];

  // Prefix / substring match (longest key wins so gpt-5-mini beats gpt-5)
  const sortedKeys = Object.keys(table).sort((a, b) => b.length - a.length);
  for (const key of sortedKeys) {
    if (normalized.startsWith(key) || normalized.includes(key)) {
      return table[key];
    }
  }
  return null;
}

export function estimateCostUsd(
  usage: TokenUsage,
  model: string | undefined,
  customPricing: Record<string, ModelPricing> = {},
): number | null {
  const pricing = lookupModelPricing(model, customPricing);
  if (!pricing) return null;

  // Treat inputTokens as uncached input tokens if cachedInputTokens are tracked separately,
  // or guard against negative values if provider reports total input including cached.
  const uncachedInput = Math.max(0, usage.inputTokens);
  const cachedInput = Math.max(0, usage.cachedInputTokens);
  const cacheWrite = Math.max(0, usage.cacheCreationTokens);
  const output = Math.max(0, usage.outputTokens);

  const cost =
    (uncachedInput * pricing.inputPerMillion +
      cachedInput * pricing.cachedInputPerMillion +
      cacheWrite * pricing.inputPerMillion * 1.25 +
      output * pricing.outputPerMillion) /
    1_000_000;

  return Number(cost.toFixed(6));
}
