import { spawn } from "node:child_process";
import {
  killProcessTree,
  registerChildProcess,
  unregisterChildProcess,
} from "../process-group.js";
import type { AdapterId, AdapterRunResult, ModelPricing, TokenUsage } from "../types.js";

export interface AdapterExecParams {
  worktreeDir: string;
  prompt: string;
  model?: string;
  timeoutMs: number;
  maxBudgetUsd?: number;
  allowUserConfig: boolean;
  permissionMode?: string;
  sandboxMode?: string;
  injectedSkillPaths: Record<string, string>;
  pricing: Record<string, ModelPricing>;
}

export interface AgentAdapter {
  readonly id: AdapterId;
  buildInvocation(params: AdapterExecParams): { command: string; args: string[] };
  parseOutput(
    stdout: string,
    stderr: string,
    context: {
      exitCode: number;
      timedOut: boolean;
      wallTimeMs: number;
      requestedModel?: string;
      injectedSkillPaths: Record<string, string>;
      pricing: Record<string, ModelPricing>;
    },
  ): AdapterRunResult;
  run(params: AdapterExecParams): Promise<AdapterRunResult>;
}

export function emptyTokenUsage(): TokenUsage {
  return {
    inputTokens: 0,
    cachedInputTokens: 0,
    cacheCreationTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    cacheHitRate: 0,
  };
}

export function computeCacheHitRate(
  uncachedInput: number,
  cachedInput: number,
  cacheCreation: number,
): number {
  const denom = uncachedInput + cachedInput + cacheCreation;
  if (denom <= 0) return 0;
  return Number((cachedInput / denom).toFixed(4));
}

export function spawnAdapterProcess(
  command: string,
  args: string[],
  cwd: string,
  timeoutMs: number,
  extraEnv: NodeJS.ProcessEnv = {},
): Promise<{ stdout: string; stderr: string; exitCode: number; timedOut: boolean; wallTimeMs: number; error?: string }> {
  return new Promise((resolve) => {
    const start = Date.now();
    const child = spawn(command, args, {
      cwd,
      detached: process.platform !== "win32",
      env: { ...process.env, ...extraEnv, FORCE_COLOR: "0" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    registerChildProcess(child);

    let stdout = "";
    let stderr = "";
    let timedOut = false;

    child.stdout.on("data", (buf: Buffer) => {
      stdout += buf.toString("utf8");
    });
    child.stderr.on("data", (buf: Buffer) => {
      stderr += buf.toString("utf8");
    });

    const timer = setTimeout(() => {
      timedOut = true;
      killProcessTree(child, "SIGTERM");
      setTimeout(() => killProcessTree(child, "SIGKILL"), 3_000).unref();
    }, timeoutMs);

    child.on("error", (err) => {
      clearTimeout(timer);
      unregisterChildProcess(child);
      resolve({
        stdout,
        stderr,
        exitCode: 127,
        timedOut,
        wallTimeMs: Date.now() - start,
        error: err.message,
      });
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      unregisterChildProcess(child);
      resolve({
        stdout,
        stderr,
        exitCode: code ?? (timedOut ? 124 : 1),
        timedOut,
        wallTimeMs: Date.now() - start,
      });
    });
  });
}

/**
 * Extracts skill names referenced via `.claude/skills/<name>/SKILL.md` or
 * `.agents/skills/<name>/SKILL.md` or any explicitly injected skill path.
 */
export function extractTriggeredSkillsFromText(
  text: string,
  injectedSkillPaths: Record<string, string>,
  into: Set<string>,
): void {
  if (!text) return;

  const regex = /(?:\.claude|\.agents)\/skills\/([a-zA-Z0-9._-]+)(?:\/SKILL\.md)?/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    if (match[1]) {
      into.add(match[1].toLowerCase());
    }
  }

  const normalizedText = text.replace(/\\/g, "/").toLowerCase();
  for (const [skillName, relPath] of Object.entries(injectedSkillPaths)) {
    const normRel = relPath.replace(/\\/g, "/").toLowerCase();
    if (normalizedText.includes(normRel)) {
      into.add(skillName.toLowerCase());
    }
  }
}
