import { z } from "zod";

// TODO: Parse boolean env vars and return structured Zod v4 validation errors.
export const envSchema = z.object({
  ENABLE_CACHE: z.string(),
  PORT: z.coerce.number().int().positive(),
});

export function parseEnv(raw: Record<string, unknown>): {
  ok: boolean;
  data?: { ENABLE_CACHE: boolean; PORT: number };
  tree?: unknown;
} {
  void raw;
  return { ok: false, tree: null };
}
