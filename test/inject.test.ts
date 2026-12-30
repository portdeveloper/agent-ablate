import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { injectArmIntoWorktree } from "../src/inject.js";
import type { ArmSpec } from "../src/types.js";

test("injectArmIntoWorktree strips existing repo instructions and maps to Claude native paths", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agent-ablate-inj-"));
  const wt = path.join(tmp, "wt");
  const srcSkillDir = path.join(tmp, "src-skill");
  try {
    fs.mkdirSync(path.join(wt, ".claude", "skills", "old-skill"), { recursive: true });
    fs.writeFileSync(path.join(wt, "AGENTS.md"), "OLD REPO AGENTS", "utf8");
    fs.writeFileSync(path.join(wt, "CLAUDE.md"), "OLD REPO CLAUDE", "utf8");
    fs.writeFileSync(path.join(wt, ".claude", "skills", "old-skill", "SKILL.md"), "OLD", "utf8");

    fs.mkdirSync(path.join(srcSkillDir, "scripts"), { recursive: true });
    fs.writeFileSync(path.join(srcSkillDir, "SKILL.md"), "---\nname: zod-v4\n---\nNew skill", "utf8");
    fs.writeFileSync(path.join(srcSkillDir, "scripts", "check.sh"), "echo hi", "utf8");

    const arm: ArmSpec = {
      id: "treatment",
      label: "treatment",
      agent: "claude",
      agentsMdContent: "# Fresh Rules\n",
      skills: [{ name: "zod-v4", sourcePath: srcSkillDir, isFile: false }],
    };

    const res = injectArmIntoWorktree(wt, arm, { rawPaths: false });

    // Pre-existing AGENTS.md & old-skill stripped
    assert.equal(fs.existsSync(path.join(wt, "AGENTS.md")), false);
    assert.equal(fs.existsSync(path.join(wt, ".claude", "skills", "old-skill")), false);
    assert.ok(res.strippedPaths.includes("AGENTS.md"));
    assert.ok(res.strippedPaths.includes("CLAUDE.md"));

    // Mapped natively for Claude Code
    assert.equal(fs.readFileSync(path.join(wt, "CLAUDE.md"), "utf8"), "# Fresh Rules\n");
    assert.equal(
      fs.readFileSync(path.join(wt, ".claude", "skills", "zod-v4", "SKILL.md"), "utf8"),
      "---\nname: zod-v4\n---\nNew skill",
    );
    assert.equal(
      fs.existsSync(path.join(wt, ".claude", "skills", "zod-v4", "scripts", "check.sh")),
      true,
    );
    assert.equal(res.skillFilePaths["zod-v4"], ".claude/skills/zod-v4/SKILL.md");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("injectArmIntoWorktree maps to Codex native paths and supports --raw-paths", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agent-ablate-inj-codex-"));
  const wtCodex = path.join(tmp, "wt-codex");
  const wtRaw = path.join(tmp, "wt-raw");
  const agentsSrc = path.join(tmp, "AGENTS.md");
  const skillFile = path.join(tmp, "SKILL.md");
  try {
    fs.mkdirSync(wtCodex, { recursive: true });
    fs.mkdirSync(wtRaw, { recursive: true });
    fs.writeFileSync(agentsSrc, "# Codex Rules\n", "utf8");
    fs.writeFileSync(skillFile, "---\nname: drizzle\n---\nUse array indexes.", "utf8");

    const codexArm: ArmSpec = {
      id: "codex-arm",
      label: "codex-arm",
      agent: "codex",
      agentsMdPath: agentsSrc,
      skills: [{ name: "drizzle", sourcePath: skillFile, isFile: true }],
    };

    const codexRes = injectArmIntoWorktree(wtCodex, codexArm, { rawPaths: false });
    assert.equal(fs.readFileSync(path.join(wtCodex, "AGENTS.md"), "utf8"), "# Codex Rules\n");
    assert.equal(codexRes.skillFilePaths.drizzle, ".agents/skills/drizzle/SKILL.md");

    // With rawPaths=true on Claude, keeps AGENTS.md and .agents/skills/
    const rawClaudeArm: ArmSpec = { ...codexArm, agent: "claude" };
    injectArmIntoWorktree(wtRaw, rawClaudeArm, { rawPaths: true });
    assert.equal(fs.existsSync(path.join(wtRaw, "AGENTS.md")), true);
    assert.equal(fs.existsSync(path.join(wtRaw, "CLAUDE.md")), false);
    assert.equal(fs.existsSync(path.join(wtRaw, ".agents", "skills", "drizzle", "SKILL.md")), true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("injectArmIntoWorktree strips dangling CLAUDE.md -> AGENTS.md symlinks and nested instruction files", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agent-ablate-inj-sym-"));
  const wt = path.join(tmp, "wt");
  try {
    fs.mkdirSync(path.join(wt, "docs"), { recursive: true });
    fs.mkdirSync(path.join(wt, "test", "e2e"), { recursive: true });
    fs.mkdirSync(path.join(wt, ".claude", "rules"), { recursive: true });
    fs.mkdirSync(path.join(wt, "node_modules", "some-pkg"), { recursive: true });

    fs.writeFileSync(path.join(wt, "AGENTS.md"), "# Root AGENTS\n", "utf8");
    // Better Auth pattern: CLAUDE.md is a symlink to AGENTS.md
    fs.symlinkSync("AGENTS.md", path.join(wt, "CLAUDE.md"));
    fs.writeFileSync(path.join(wt, "docs", "AGENTS.md"), "# Nested docs AGENTS\n", "utf8");
    fs.writeFileSync(path.join(wt, "test", "e2e", "CLAUDE.md"), "# Nested e2e CLAUDE\n", "utf8");
    fs.writeFileSync(path.join(wt, ".claude", "rules", "extra.md"), "# Rule\n", "utf8");
    fs.writeFileSync(path.join(wt, "node_modules", "some-pkg", "AGENTS.md"), "# Dep AGENTS\n", "utf8");

    const arm: ArmSpec = {
      id: "claude-arm",
      label: "claude-arm",
      agent: "claude",
      agentsMdContent: "# Fresh Claude Rules\n",
      skills: [],
    };

    const res = injectArmIntoWorktree(wt, arm, { rawPaths: false });

    // Dangling symlink must be unlinked, not followed!
    assert.equal(fs.existsSync(path.join(wt, "AGENTS.md")), false);
    assert.equal(fs.lstatSync(path.join(wt, "CLAUDE.md")).isSymbolicLink(), false);
    assert.equal(fs.readFileSync(path.join(wt, "CLAUDE.md"), "utf8"), "# Fresh Claude Rules\n");
    assert.ok(res.strippedPaths.includes("AGENTS.md"));
    assert.ok(res.strippedPaths.includes("CLAUDE.md"));
    assert.ok(res.strippedPaths.includes("docs/AGENTS.md"));
    assert.ok(res.strippedPaths.includes("test/e2e/CLAUDE.md"));
    assert.ok(res.strippedPaths.includes(".claude/rules"));
    assert.equal(fs.existsSync(path.join(wt, "docs", "AGENTS.md")), false);
    assert.equal(fs.existsSync(path.join(wt, "test", "e2e", "CLAUDE.md")), false);
    assert.equal(fs.existsSync(path.join(wt, ".claude", "rules")), false);
    // node_modules should NOT be touched
    assert.equal(fs.existsSync(path.join(wt, "node_modules", "some-pkg", "AGENTS.md")), true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
