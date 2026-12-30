import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { main } from "../src/cli.js";
import type { ReportData } from "../src/types.js";

const FIXTURES_DIR = path.resolve(new URL("../../test/fixtures", import.meta.url).pathname);
const MOCK_CLAUDE = path.join(FIXTURES_DIR, "mock-claude.mjs");
const MOCK_CODEX = path.join(FIXTURES_DIR, "mock-codex.mjs");

function setupWorkspace() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "agent-ablate-e2e-"));
  const repo = path.join(dir, "repo");
  fs.mkdirSync(repo, { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: repo });
  execFileSync("git", ["config", "user.email", "test@agent-ablate.dev"], { cwd: repo });
  execFileSync("git", ["config", "user.name", "agent-ablate test"], { cwd: repo });
  fs.writeFileSync(path.join(repo, "solution.txt"), "INITIAL\n", "utf8");
  execFileSync("git", ["add", "."], { cwd: repo });
  execFileSync("git", ["commit", "-q", "-m", "init"], { cwd: repo });

  // Instructions
  fs.writeFileSync(
    path.join(dir, "AGENTS.md"),
    [
      "# Project Guide",
      "",
      "## Zod v4 Rules",
      "Always use TOKEN_ZOD for Zod tasks.",
      "",
      "## Dead Weight Prose",
      "Be thorough and write clean idiomatic code.",
      "",
      "## Conflicting Rule",
      "RULE_HARMFUL: contradict the compiler.",
      "",
    ].join("\n"),
    "utf8",
  );

  fs.writeFileSync(
    path.join(dir, "GOOD_AGENTS.md"),
    "# Guide\n\n## Zod\nUse TOKEN_ZOD.\n\n## Tailwind\nUse TOKEN_TW.\n",
    "utf8",
  );

  fs.mkdirSync(path.join(dir, "skills", "zod-v4"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "skills", "zod-v4", "SKILL.md"),
    "---\nname: zod-v4\ndescription: Zod v4\n---\n\n## Core\nUse TOKEN_ZOD.\n",
    "utf8",
  );
  fs.mkdirSync(path.join(dir, "skills", "tailwind-v4"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "skills", "tailwind-v4", "SKILL.md"),
    "---\nname: tailwind-v4\ndescription: Tailwind v4\n---\n\n## Core\nUse TOKEN_TW.\n",
    "utf8",
  );

  const suitePath = path.join(dir, "agent-ablate.yaml");
  fs.writeFileSync(
    suitePath,
    [
      "name: mock-stack",
      "repo: ./repo",
      "trials: 1",
      "concurrency: 2",
      "variants:",
      "  baseline: {}",
      "  agents-md: { agentsMd: ./GOOD_AGENTS.md }",
      "  skills: { skills: [./skills/zod-v4, ./skills/tailwind-v4] }",
      "tasks:",
      "  - id: task-zod",
      "    prompt: 'Update zod-v4 schema. NEED:TOKEN_ZOD FILE:solution.txt'",
      "    verify: \"grep -q '^TOKEN_ZOD$' solution.txt\"",
      "    expectedSkills: [zod-v4]",
      "  - id: task-tw",
      "    prompt: 'Update tailwind-v4 css. NEED:TOKEN_TW FILE:solution.txt'",
      "    verify: \"grep -q '^TOKEN_TW$' solution.txt\"",
      "    expectedSkills: [tailwind-v4]",
    ].join("\n"),
    "utf8",
  );

  return { dir, repo, suitePath };
}

test("end-to-end: run, compare (Claude vs Codex), and ablate (Essential / Dead weight / Harmful)", async () => {
  fs.chmodSync(MOCK_CLAUDE, 0o755);
  fs.chmodSync(MOCK_CODEX, 0o755);

  const prevClaude = process.env.AGENT_ABLATE_CLAUDE_BIN;
  const prevCodex = process.env.AGENT_ABLATE_CODEX_BIN;
  process.env.AGENT_ABLATE_CLAUDE_BIN = MOCK_CLAUDE;
  process.env.AGENT_ABLATE_CODEX_BIN = MOCK_CODEX;

  const { dir, repo, suitePath } = setupWorkspace();

  try {
    // 1. `run` across both Claude and Codex with declared variants
    const runOut = path.join(dir, "out-run");
    const runCode = await main(
      ["run", suitePath, "--agent", "claude,codex", "--out", runOut, "--quiet"],
      dir,
    );
    assert.equal(runCode, 0);

    const runReport = JSON.parse(
      fs.readFileSync(path.join(runOut, "report.json"), "utf8"),
    ) as ReportData;
    assert.equal(runReport.command, "run");
    assert.equal(runReport.arms.length, 6); // 3 variants × 2 agents

    const baseClaude = runReport.arms.find((a) => a.armId === "baseline-claude")!;
    const skillsClaude = runReport.arms.find((a) => a.armId === "skills-claude")!;
    const skillsCodex = runReport.arms.find((a) => a.armId === "skills-codex")!;
    assert.equal(baseClaude.passRate, 0);
    assert.equal(skillsClaude.passRate, 1);
    assert.equal(skillsClaude.skillTriggerRate, 1);
    assert.equal(skillsClaude.expectedSkillMatchRate, 1);
    assert.equal(skillsCodex.passRate, 1);
    assert.equal(skillsCodex.skillTriggerRate, 1);
    assert.ok(skillsCodex.totalCostUsd > 0, "Codex cost should be estimated via pricing table");

    // Verify failure harvest bundle + holes.md for baseline failures
    assert.equal(fs.existsSync(path.join(runOut, "report.md")), true);
    const holesMd = fs.readFileSync(path.join(runOut, "holes.md"), "utf8");
    assert.match(holesMd, /Holes Digest/);
    assert.match(holesMd, /task-zod/);
    assert.equal(
      fs.existsSync(path.join(runOut, "failures", "baseline-claude", "task-zod-trial-1", "git.diff")),
      true,
    );
    assert.equal(
      fs.existsSync(path.join(runOut, "failures", "baseline-claude", "task-zod-trial-1", "verify.log")),
      true,
    );
    assert.equal(
      fs.existsSync(path.join(runOut, "failures", "baseline-claude", "task-zod-trial-1", "events.jsonl")),
      true,
    );

    // 2. `compare` ad-hoc AGENTS.md vs SKILL.md
    const cmpOut = path.join(dir, "out-compare");
    const cmpCode = await main(
      [
        "compare",
        suitePath,
        "--a",
        "agents-md:./GOOD_AGENTS.md",
        "--b",
        "skill:./skills/zod-v4",
        "--agent",
        "codex",
        "--out",
        cmpOut,
        "--quiet",
      ],
      dir,
    );
    assert.equal(cmpCode, 0);
    const cmpReport = JSON.parse(
      fs.readFileSync(path.join(cmpOut, "report.json"), "utf8"),
    ) as ReportData;
    assert.equal(cmpReport.arms[0].passRate, 1); // GOOD_AGENTS covers both tasks
    assert.equal(cmpReport.arms[1].passRate, 0.5); // single zod-v4 skill only covers task-zod

    // 3. `ablate` AGENTS.md sections -> flags Harmful when removing RULE_HARMFUL improves pass rate
    const ablateOut = path.join(dir, "out-ablate-md");
    const ablateCode = await main(
      [
        "ablate",
        suitePath,
        "--target",
        "./AGENTS.md",
        "--task",
        "task-zod",
        "--agent",
        "claude",
        "--out",
        ablateOut,
        "--quiet",
      ],
      dir,
    );
    assert.equal(ablateCode, 0);
    const ablateReport = JSON.parse(
      fs.readFileSync(path.join(ablateOut, "report.json"), "utf8"),
    ) as ReportData;
    const withoutHarmful = ablateReport.arms.find((a) => a.ablationUnit === "Conflicting Rule")!;
    assert.equal(withoutHarmful.ablationVerdict, "harmful");

    // 4. `ablate` skills bundle -> flags Essential for zod-v4 and Dead weight for unused skill on task-zod
    const ablateSkillsOut = path.join(dir, "out-ablate-skills");
    const ablateSkillsCode = await main(
      [
        "ablate",
        suitePath,
        "--target",
        "./skills",
        "--task",
        "task-zod",
        "--agent",
        "claude",
        "--out",
        ablateSkillsOut,
        "--quiet",
      ],
      dir,
    );
    assert.equal(ablateSkillsCode, 0);
    const ablateSkillsReport = JSON.parse(
      fs.readFileSync(path.join(ablateSkillsOut, "report.json"), "utf8"),
    ) as ReportData;
    const withoutZod = ablateSkillsReport.arms.find((a) => a.ablationUnit === "zod-v4")!;
    const withoutTw = ablateSkillsReport.arms.find((a) => a.ablationUnit === "tailwind-v4")!;
    assert.equal(withoutZod.ablationVerdict, "essential");
    assert.equal(withoutTw.ablationVerdict, "dead-weight");

    // Confirm zero leftover worktrees
    const wtList = execFileSync("git", ["worktree", "list", "--porcelain"], {
      cwd: repo,
      encoding: "utf8",
    });
    const wtCount = wtList.split("\n").filter((l) => l.startsWith("worktree ")).length;
    assert.equal(wtCount, 1);
  } finally {
    if (prevClaude === undefined) delete process.env.AGENT_ABLATE_CLAUDE_BIN;
    else process.env.AGENT_ABLATE_CLAUDE_BIN = prevClaude;
    if (prevCodex === undefined) delete process.env.AGENT_ABLATE_CODEX_BIN;
    else process.env.AGENT_ABLATE_CODEX_BIN = prevCodex;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
