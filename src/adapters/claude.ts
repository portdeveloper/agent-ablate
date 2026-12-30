import { sanitizeSlug } from "../config.js";
import { estimateCostUsd } from "../pricing.js";
import type { AdapterRunResult, TokenUsage } from "../types.js";
import {
  computeCacheHitRate,
  extractTriggeredSkillsFromText,
  spawnAdapterProcess,
  type AdapterExecParams,
  type AgentAdapter,
} from "./types.js";

function num(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

export class ClaudeCodeAdapter implements AgentAdapter {
  readonly id = "claude" as const;

  buildInvocation(params: AdapterExecParams): { command: string; args: string[] } {
    const command = process.env.AGENT_ABLATE_CLAUDE_BIN || "claude";
    const args: string[] = [
      "-p",
      params.prompt,
      "--output-format",
      "stream-json",
      "--verbose",
      "--no-session-persistence",
    ];

    if (!params.allowUserConfig) {
      args.push("--setting-sources", "project", "--strict-mcp-config");
    }

    const permissionMode = params.permissionMode ?? "acceptEdits";
    if (permissionMode === "bypassPermissions") {
      args.push("--dangerously-skip-permissions");
    } else {
      args.push(
        "--permission-mode",
        permissionMode,
        "--permission-prompts",
        "none",
        "--allowedTools",
        "Edit,Write,Read,Bash,Glob,Grep,Skill",
      );
    }

    if (params.model) {
      args.push("--model", params.model);
    }

    if (params.maxBudgetUsd !== undefined) {
      args.push("--max-budget-usd", String(params.maxBudgetUsd));
    }

    return { command, args };
  }

  parseOutput(
    stdout: string,
    stderr: string,
    context: {
      exitCode: number;
      timedOut: boolean;
      wallTimeMs: number;
      requestedModel?: string;
      injectedSkillPaths: Record<string, string>;
      pricing: Record<string, import("../types.js").ModelPricing>;
    },
  ): AdapterRunResult {
    const triggered = new Set<string>();
    let modelUsed = context.requestedModel;
    let resultTurns: number | null = null;
    let assistantTurns = 0;
    let nativeCostUsd: number | null = null;
    let resultError: string | undefined;
    let permissionDenials = 0;

    // Aggregated usage from final `result` event (preferred when present)
    let finalUsage: {
      input: number;
      cached: number;
      cacheCreation: number;
      output: number;
    } | null = null;

    // Fallback usage accumulated from assistant messages
    const seenMessageIds = new Set<string>();
    let accInput = 0;
    let accCached = 0;
    let accCacheCreation = 0;
    let accOutput = 0;

    const lines = stdout.split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || !line.startsWith("{")) continue;

      let event: Record<string, unknown>;
      try {
        event = JSON.parse(line) as Record<string, unknown>;
      } catch {
        continue;
      }

      const type = event.type;

      if (type === "system") {
        if (typeof event.model === "string" && event.model) {
          modelUsed = event.model;
        }
        if (event.subtype === "permission_denied") {
          permissionDenials += 1;
        }
      }

      if (type === "permission_denied") {
        permissionDenials += 1;
      }

      if (type === "assistant" && event.message && typeof event.message === "object") {
        const msg = event.message as Record<string, unknown>;
        const msgId = typeof msg.id === "string" ? msg.id : undefined;
        const isNewMsg = !msgId || !seenMessageIds.has(msgId);
        if (msgId) seenMessageIds.add(msgId);

        if (isNewMsg) {
          assistantTurns += 1;
        }

        if (typeof msg.model === "string" && msg.model) {
          modelUsed = msg.model;
        }

        if (isNewMsg && msg.usage && typeof msg.usage === "object") {
          const u = msg.usage as Record<string, unknown>;
          accInput += num(u.input_tokens);
          accCached += num(u.cache_read_input_tokens);
          accCacheCreation += num(u.cache_creation_input_tokens);
          accOutput += num(u.output_tokens);
        }

        if (Array.isArray(msg.content)) {
          for (const block of msg.content) {
            if (!block || typeof block !== "object") continue;
            const b = block as Record<string, unknown>;
            if (b.type === "tool_use") {
              const toolName = typeof b.name === "string" ? b.name : "";
              const inputObj = b.input && typeof b.input === "object" ? (b.input as Record<string, unknown>) : null;

              if (toolName.toLowerCase() === "skill" && inputObj) {
                const skillArg =
                  typeof inputObj.skill === "string"
                    ? inputObj.skill
                    : typeof inputObj.name === "string"
                      ? inputObj.name
                      : null;
                if (skillArg) {
                  triggered.add(sanitizeSlug(skillArg));
                }
              }

              if (inputObj) {
                extractTriggeredSkillsFromText(
                  JSON.stringify(inputObj),
                  context.injectedSkillPaths,
                  triggered,
                );
              }
            }
          }
        }
      }

      if (type === "result") {
        if (typeof event.num_turns === "number") {
          resultTurns = event.num_turns;
        }
        if (typeof event.total_cost_usd === "number" && Number.isFinite(event.total_cost_usd)) {
          nativeCostUsd = event.total_cost_usd;
        } else if (typeof event.cost_usd === "number" && Number.isFinite(event.cost_usd)) {
          nativeCostUsd = event.cost_usd;
        }
        if (event.is_error === true && typeof event.result === "string") {
          resultError = event.result;
        }
        if (event.usage && typeof event.usage === "object") {
          const u = event.usage as Record<string, unknown>;
          finalUsage = {
            input: num(u.input_tokens),
            cached: num(u.cache_read_input_tokens),
            cacheCreation: num(u.cache_creation_input_tokens),
            output: num(u.output_tokens),
          };
        }
        if (Array.isArray(event.permission_denials) && event.permission_denials.length > 0) {
          permissionDenials = Math.max(permissionDenials, event.permission_denials.length);
        }
        if (!modelUsed && event.modelUsage && typeof event.modelUsage === "object") {
          const firstModel = Object.keys(event.modelUsage as Record<string, unknown>)[0];
          if (firstModel) modelUsed = firstModel;
        }
      }
    }

    const inputTokens = finalUsage ? finalUsage.input : accInput;
    const cachedInputTokens = finalUsage ? finalUsage.cached : accCached;
    const cacheCreationTokens = finalUsage ? finalUsage.cacheCreation : accCacheCreation;
    const outputTokens = finalUsage ? finalUsage.output : accOutput;
    const totalTokens = inputTokens + cachedInputTokens + cacheCreationTokens + outputTokens;

    const usage: TokenUsage = {
      inputTokens,
      cachedInputTokens,
      cacheCreationTokens,
      outputTokens,
      totalTokens,
      cacheHitRate: computeCacheHitRate(inputTokens, cachedInputTokens, cacheCreationTokens),
    };

    const estimated =
      nativeCostUsd === null ? estimateCostUsd(usage, modelUsed, context.pricing) : null;
    const costUsd = nativeCostUsd !== null ? nativeCostUsd : estimated;
    const costEstimated = nativeCostUsd === null && estimated !== null;

    // Clear timeout race if process exited cleanly and reported final aggregated result usage
    const effectiveTimedOut = context.timedOut && !(context.exitCode === 0 && finalUsage !== null);

    return {
      exitCode: context.exitCode,
      timedOut: effectiveTimedOut,
      wallTimeMs: context.wallTimeMs,
      turns: resultTurns ?? assistantTurns,
      usage,
      costUsd,
      costEstimated,
      modelUsed,
      triggeredSkills: Array.from(triggered).sort(),
      ...(permissionDenials > 0 ? { permissionDenials } : {}),
      rawEvents: stdout,
      stderr,
      error: resultError,
    };
  }

  async run(params: AdapterExecParams): Promise<AdapterRunResult> {
    const { command, args } = this.buildInvocation(params);
    const proc = await spawnAdapterProcess(command, args, params.worktreeDir, params.timeoutMs);
    const parsed = this.parseOutput(proc.stdout, proc.stderr, {
      exitCode: proc.exitCode,
      timedOut: proc.timedOut,
      wallTimeMs: proc.wallTimeMs,
      requestedModel: params.model,
      injectedSkillPaths: params.injectedSkillPaths,
      pricing: params.pricing,
    });
    if (proc.error && !parsed.error) {
      parsed.error = proc.error;
    }
    return parsed;
  }
}
