import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { ClaudeCodeAdapter } from "../src/adapters/claude.js";
import { CodexAdapter } from "../src/adapters/codex.js";

test("ClaudeCodeAdapter parses stream-json usage, native cost, cache hit %, and skill triggers", () => {
  const adapter = new ClaudeCodeAdapter();
  const stdout = [
    JSON.stringify({ type: "system", subtype: "init", model: "claude-sonnet-4-20250514" }),
    JSON.stringify({
      type: "assistant",
      message: {
        id: "m1",
        model: "claude-sonnet-4-20250514",
        content: [
          { type: "tool_use", name: "Skill", input: { skill: "zod-v4" } },
          { type: "tool_use", name: "Read", input: { file_path: ".claude/skills/tailwind-v4/SKILL.md" } },
        ],
        usage: {
          input_tokens: 500,
          cache_read_input_tokens: 2000,
          cache_creation_input_tokens: 100,
          output_tokens: 80,
        },
      },
    }),
    JSON.stringify({
      type: "result",
      subtype: "success",
      num_turns: 3,
      total_cost_usd: 0.0123,
      usage: {
        input_tokens: 1000,
        cache_read_input_tokens: 4000,
        cache_creation_input_tokens: 0,
        output_tokens: 250,
      },
    }),
  ].join("\n");

  const parsed = adapter.parseOutput(stdout, "", {
    exitCode: 0,
    timedOut: false,
    wallTimeMs: 1200,
    injectedSkillPaths: { "zod-v4": ".claude/skills/zod-v4/SKILL.md" },
    pricing: {},
  });

  assert.equal(parsed.turns, 3);
  assert.equal(parsed.costUsd, 0.0123);
  assert.equal(parsed.costEstimated, false);
  assert.equal(parsed.usage.inputTokens, 1000);
  assert.equal(parsed.usage.cachedInputTokens, 4000);
  assert.equal(parsed.usage.outputTokens, 250);
  assert.equal(parsed.usage.totalTokens, 5250);
  assert.equal(parsed.usage.cacheHitRate, 0.8);
  assert.deepEqual(parsed.triggeredSkills, ["tailwind-v4", "zod-v4"]);
});

test("ClaudeCodeAdapter falls back to assistant message usage and pricing table when result is absent", () => {
  const adapter = new ClaudeCodeAdapter();
  const stdout = [
    JSON.stringify({
      type: "assistant",
      message: {
        id: "m1",
        model: "claude-sonnet-4-20250514",
        content: [{ type: "text", text: "working" }],
        usage: {
          input_tokens: 1_000_000,
          cache_read_input_tokens: 0,
          cache_creation_input_tokens: 0,
          output_tokens: 0,
        },
      },
    }),
  ].join("\n");

  const parsed = adapter.parseOutput(stdout, "", {
    exitCode: 124,
    timedOut: true,
    wallTimeMs: 5000,
    injectedSkillPaths: {},
    pricing: {},
  });

  assert.equal(parsed.turns, 1);
  assert.equal(parsed.costEstimated, true);
  assert.equal(parsed.costUsd, 3);
});

test("CodexAdapter parses multi-turn JSONL usage, subtracts cached input, detects skill reads, and estimates cost", () => {
  const adapter = new CodexAdapter();
  const stdout = [
    JSON.stringify({ type: "thread.started", thread_id: "t1", model: "gpt-5-codex" }),
    JSON.stringify({ type: "turn.started" }),
    JSON.stringify({
      type: "item.completed",
      item: {
        id: "c1",
        type: "command_execution",
        command: "sed -n '1,120p' .agents/skills/drizzle/SKILL.md",
      },
    }),
    JSON.stringify({
      type: "turn.completed",
      usage: { input_tokens: 10000, cached_input_tokens: 7000, output_tokens: 400 },
    }),
    JSON.stringify({ type: "turn.started" }),
    JSON.stringify({
      type: "turn.completed",
      usage: { input_tokens: 5000, cached_input_tokens: 4000, output_tokens: 200 },
    }),
  ].join("\n");

  const parsed = adapter.parseOutput(stdout, "", {
    exitCode: 0,
    timedOut: false,
    wallTimeMs: 2500,
    injectedSkillPaths: { drizzle: ".agents/skills/drizzle/SKILL.md" },
    pricing: {},
  });

  assert.equal(parsed.turns, 2);
  assert.equal(parsed.usage.inputTokens, 4000); // 15000 total input - 11000 cached
  assert.equal(parsed.usage.cachedInputTokens, 11000);
  assert.equal(parsed.usage.outputTokens, 600);
  assert.equal(parsed.usage.totalTokens, 15600);
  assert.equal(parsed.usage.cacheHitRate, Number((11000 / 15000).toFixed(4)));
  assert.equal(parsed.costEstimated, true);
  assert.ok(parsed.costUsd !== null && parsed.costUsd > 0);
  assert.deepEqual(parsed.triggeredSkills, ["drizzle"]);
});

test("Adapters build hermetic invocations by default and honor allowUserConfig", () => {
  const claude = new ClaudeCodeAdapter();
  const cHermetic = claude.buildInvocation({
    worktreeDir: "/tmp/wt",
    prompt: "hi",
    timeoutMs: 1000,
    allowUserConfig: false,
    injectedSkillPaths: {},
    pricing: {},
  });
  assert.ok(cHermetic.args.includes("--setting-sources"));
  assert.ok(cHermetic.args.includes("--strict-mcp-config"));
  assert.ok(cHermetic.args.includes("--no-session-persistence"));

  const cOpen = claude.buildInvocation({
    worktreeDir: "/tmp/wt",
    prompt: "hi",
    timeoutMs: 1000,
    allowUserConfig: true,
    injectedSkillPaths: {},
    pricing: {},
  });
  assert.ok(!cOpen.args.includes("--setting-sources"));

  const codex = new CodexAdapter();
  const xHermetic = codex.buildInvocation({
    worktreeDir: "/tmp/wt",
    prompt: "hi",
    timeoutMs: 1000,
    allowUserConfig: false,
    injectedSkillPaths: {},
    pricing: {},
  });
  assert.ok(xHermetic.args.includes("--ignore-user-config"));
  assert.ok(xHermetic.args.includes("--ignore-rules"));
  assert.ok(xHermetic.args.includes("--ephemeral"));
});

test("ClaudeCodeAdapter surfaces permissionDenials and clears timeout race on clean result", () => {
  const adapter = new ClaudeCodeAdapter();
  const stdout = [
    JSON.stringify({ type: "system", subtype: "permission_denied", tool_name: "Bash" }),
    JSON.stringify({
      type: "result",
      subtype: "success",
      num_turns: 2,
      total_cost_usd: 0.05,
      permission_denials: [{ tool_name: "Bash" }, { tool_name: "Bash" }],
      usage: {
        input_tokens: 100,
        cache_read_input_tokens: 900,
        cache_creation_input_tokens: 0,
        output_tokens: 50,
      },
    }),
  ].join("\n");

  const parsed = adapter.parseOutput(stdout, "", {
    exitCode: 0,
    timedOut: true, // race: timer fired just as process exited 0 with final result
    wallTimeMs: 5000,
    injectedSkillPaths: {},
    pricing: {},
  });

  assert.equal(parsed.timedOut, false);
  assert.equal(parsed.permissionDenials, 2);
});

test("CodexAdapter isolates HOME and CODEX_HOME when allowUserConfig is false", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agent-ablate-codex-iso-"));
  const fakeBin = path.join(tmp, "fake-codex.mjs");
  const dumpFile = path.join(tmp, "env-dump.json");
  fs.writeFileSync(
    fakeBin,
    `#!/usr/bin/env node
import fs from "node:fs";
fs.writeFileSync(${JSON.stringify(dumpFile)}, JSON.stringify({ HOME: process.env.HOME, CODEX_HOME: process.env.CODEX_HOME }));
console.log(JSON.stringify({ type: "turn.started" }));
console.log(JSON.stringify({ type: "turn.completed", usage: { input_tokens: 100, cached_input_tokens: 0, output_tokens: 10 } }));
`,
    "utf8",
  );
  fs.chmodSync(fakeBin, 0o755);

  const prevBin = process.env.AGENT_ABLATE_CODEX_BIN;
  process.env.AGENT_ABLATE_CODEX_BIN = fakeBin;
  try {
    const adapter = new CodexAdapter();
    await adapter.run({
      worktreeDir: tmp,
      prompt: "test",
      timeoutMs: 10_000,
      allowUserConfig: false,
      injectedSkillPaths: {},
      pricing: {},
    });

    const dumped = JSON.parse(fs.readFileSync(dumpFile, "utf8")) as { HOME: string; CODEX_HOME: string };
    assert.notEqual(dumped.HOME, os.homedir());
    assert.ok(dumped.HOME.includes("agent-ablate-codex-home-"));
    assert.equal(dumped.CODEX_HOME, path.join(dumped.HOME, ".codex"));
    // Isolated temp dir must be cleaned up after run
    assert.equal(fs.existsSync(dumped.HOME), false);
  } finally {
    if (prevBin === undefined) delete process.env.AGENT_ABLATE_CODEX_BIN;
    else process.env.AGENT_ABLATE_CODEX_BIN = prevBin;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
