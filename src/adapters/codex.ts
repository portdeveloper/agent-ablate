import fs from "node:fs";
import os from "node:os";
import path from "node:path";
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

export class CodexAdapter implements AgentAdapter {
  readonly id = "codex" as const;

  buildInvocation(params: AdapterExecParams): { command: string; args: string[] } {
    const command = process.env.AGENT_ABLATE_CODEX_BIN || "codex";
    const sandbox = params.sandboxMode ?? "workspace-write";
    const args: string[] = [
      "exec",
      "--json",
      "--ephemeral",
      "--sandbox",
      sandbox,
      "-C",
      params.worktreeDir,
    ];

    if (!params.allowUserConfig) {
      args.push("--ignore-user-config", "--ignore-rules");
    }

    if (params.model) {
      args.push("-m", params.model);
    }

    args.push(params.prompt);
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
    let completedTurns = 0;
    let startedTurns = 0;
    let rawInputTotal = 0;
    let cachedInputTotal = 0;
    let outputTotal = 0;
    let nativeCostUsd: number | null = null;
    let errorMsg: string | undefined;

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

      const type = typeof event.type === "string" ? event.type : "";

      if (typeof event.model === "string" && event.model) {
        modelUsed = event.model;
      }

      if (type === "turn.started") {
        startedTurns += 1;
      }

      if (type === "turn.completed") {
        completedTurns += 1;
        if (event.usage && typeof event.usage === "object") {
          const u = event.usage as Record<string, unknown>;
          rawInputTotal += num(u.input_tokens);
          cachedInputTotal += num(u.cached_input_tokens ?? u.cache_read_input_tokens);
          outputTotal += num(u.output_tokens);
        }
        if (typeof event.total_cost_usd === "number" && Number.isFinite(event.total_cost_usd)) {
          nativeCostUsd = (nativeCostUsd ?? 0) + event.total_cost_usd;
        } else if (typeof event.cost_usd === "number" && Number.isFinite(event.cost_usd)) {
          nativeCostUsd = (nativeCostUsd ?? 0) + event.cost_usd;
        }
      }

      if (type === "turn.failed" || type === "error") {
        const msg =
          typeof event.message === "string"
            ? event.message
            : event.error && typeof (event.error as Record<string, unknown>).message === "string"
              ? String((event.error as Record<string, unknown>).message)
              : undefined;
        if (msg) errorMsg = msg;
      }

      // Inspect item events for skill usage (command_execution, file reads, skill invocations)
      if (event.item && typeof event.item === "object") {
        const item = event.item as Record<string, unknown>;
        const itemType = typeof item.type === "string" ? item.type.toLowerCase() : "";

        if (itemType.includes("skill")) {
          const sName =
            typeof item.name === "string"
              ? item.name
              : typeof item.skill === "string"
                ? item.skill
                : null;
          if (sName) triggered.add(sanitizeSlug(sName));
        }

        const candidateFields = [
          item.command,
          item.path,
          item.file_path,
          item.arguments,
          item.name,
        ];
        for (const field of candidateFields) {
          if (typeof field === "string") {
            extractTriggeredSkillsFromText(field, context.injectedSkillPaths, triggered);
          } else if (field && typeof field === "object") {
            extractTriggeredSkillsFromText(
              JSON.stringify(field),
              context.injectedSkillPaths,
              triggered,
            );
          }
        }
      }
    }

    // OpenAI / Codex `input_tokens` includes `cached_input_tokens`
    const uncachedInputTokens = Math.max(0, rawInputTotal - cachedInputTotal);
    const totalTokens = rawInputTotal + outputTotal;
    const usage: TokenUsage = {
      inputTokens: uncachedInputTokens,
      cachedInputTokens: cachedInputTotal,
      cacheCreationTokens: 0,
      outputTokens: outputTotal,
      totalTokens,
      cacheHitRate: computeCacheHitRate(uncachedInputTokens, cachedInputTotal, 0),
    };

    const effectiveModel = modelUsed ?? "gpt-5-codex";
    const estimated =
      nativeCostUsd === null ? estimateCostUsd(usage, effectiveModel, context.pricing) : null;
    const costUsd = nativeCostUsd !== null ? nativeCostUsd : estimated;
    const costEstimated = nativeCostUsd === null && estimated !== null;

    // Clear timeout race if process exited cleanly after completing at least one turn
    const effectiveTimedOut = context.timedOut && !(context.exitCode === 0 && completedTurns > 0);

    return {
      exitCode: context.exitCode,
      timedOut: effectiveTimedOut,
      wallTimeMs: context.wallTimeMs,
      turns: completedTurns > 0 ? completedTurns : startedTurns,
      usage,
      costUsd,
      costEstimated,
      modelUsed,
      triggeredSkills: Array.from(triggered).sort(),
      rawEvents: stdout,
      stderr,
      error: errorMsg,
    };
  }

  async run(params: AdapterExecParams): Promise<AdapterRunResult> {
    const { command, args } = this.buildInvocation(params);
    let isolatedHomeDir: string | null = null;
    const extraEnv: NodeJS.ProcessEnv = {};

    if (!params.allowUserConfig) {
      // Codex discovers user skills under $HOME/.agents/skills/ even with --ignore-user-config.
      // Isolate HOME and CODEX_HOME to a clean temp dir while preserving only auth.json so
      // host user skills cannot leak into hermetic A/B or ablation runs.
      isolatedHomeDir = fs.mkdtempSync(path.join(os.tmpdir(), "agent-ablate-codex-home-"));
      const isolatedCodexHome = path.join(isolatedHomeDir, ".codex");
      fs.mkdirSync(isolatedCodexHome, { recursive: true });
      const realCodexHome = process.env.CODEX_HOME || path.join(os.homedir(), ".codex");
      const realAuthJson = path.join(realCodexHome, "auth.json");
      if (fs.existsSync(realAuthJson)) {
        try {
          fs.symlinkSync(realAuthJson, path.join(isolatedCodexHome, "auth.json"));
        } catch {
          // Fall back to copy if symlink fails (e.g. restricted FS)
          try {
            fs.copyFileSync(realAuthJson, path.join(isolatedCodexHome, "auth.json"));
          } catch {
            // Ignore if unreadable (e.g. OPENAI_API_KEY auth)
          }
        }
      }
      extraEnv.HOME = isolatedHomeDir;
      extraEnv.CODEX_HOME = isolatedCodexHome;
    }

    try {
      const proc = await spawnAdapterProcess(
        command,
        args,
        params.worktreeDir,
        params.timeoutMs,
        extraEnv,
      );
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
    } finally {
      if (isolatedHomeDir) {
        try {
          fs.rmSync(isolatedHomeDir, { recursive: true, force: true });
        } catch {
          // Ignore cleanup errors
        }
      }
    }
  }
}
