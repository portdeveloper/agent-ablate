import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { loadSuiteConfig, parseCompareArmSpec } from "../src/config.js";

test("loadSuiteConfig parses YAML suite with promptFile, variants, and defaults", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agent-ablate-cfg-"));
  try {
    fs.writeFileSync(path.join(tmp, "AGENTS.md"), "# Guide\n", "utf8");
    fs.mkdirSync(path.join(tmp, "skills", "zod-v4"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "skills", "zod-v4", "SKILL.md"),
      "---\nname: zod-v4\ndescription: Zod v4 rules\n---\n\n## Errors\nUse error param.\n",
      "utf8",
    );
    fs.writeFileSync(path.join(tmp, "p1.md"), "Migrate schema to Zod v4.", "utf8");

    const yamlPath = path.join(tmp, "agent-ablate.yaml");
    fs.writeFileSync(
      yamlPath,
      [
        "name: demo-suite",
        "repo: .",
        "symlinkPaths: [node_modules]",
        "trials: 2",
        "variants:",
        "  baseline: {}",
        "  agents: { agentsMd: ./AGENTS.md }",
        "  skills: { skills: [./skills/zod-v4] }",
        "tasks:",
        "  - id: t1",
        "    ref: abc123^",
        "    promptFile: ./p1.md",
        "    verify: 'echo ok'",
        "    expectedSkills: [zod-v4]",
        "  - id: t2",
        "    prompt: 'Fix tailwind'",
        "    verify:",
        "      - 'echo step1'",
        "      - 'echo step2'",
      ].join("\n"),
      "utf8",
    );

    const suite = loadSuiteConfig(yamlPath);
    assert.equal(suite.name, "demo-suite");
    assert.equal(suite.trials, 2);
    assert.equal(suite.concurrency, 2);
    assert.deepEqual(suite.symlinkPaths, ["node_modules"]);
    assert.equal(suite.tasks.length, 2);
    assert.equal(suite.tasks[0].prompt, "Migrate schema to Zod v4.");
    assert.equal(suite.tasks[0].ref, "abc123^");
    assert.deepEqual(suite.tasks[0].expectedSkills, ["zod-v4"]);
    assert.deepEqual(suite.tasks[1].verify, ["echo step1", "echo step2"]);

    // parseCompareArmSpec handles YAML variants, ad-hoc agents-md/skill, and agent:model
    const armVariant = parseCompareArmSpec("agents", suite, "claude", undefined, tmp);
    assert.equal(armVariant.agentsMdPath, path.join(tmp, "AGENTS.md"));

    const armSkill = parseCompareArmSpec("skill:./skills/zod-v4", suite, "codex", undefined, tmp);
    assert.equal(armSkill.agent, "codex");
    assert.equal(armSkill.skills.length, 1);
    assert.equal(armSkill.skills[0].name, "zod-v4");

    const armModel = parseCompareArmSpec("codex:o3", suite, "claude", undefined, tmp);
    assert.equal(armModel.agent, "codex");
    assert.equal(armModel.model, "o3");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("loadSuiteConfig also parses JSON suites and rejects duplicate task ids", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agent-ablate-json-"));
  try {
    const jsonPath = path.join(tmp, "suite.json");
    fs.writeFileSync(
      jsonPath,
      JSON.stringify({
        name: "json-suite",
        tasks: [
          { id: "dup", prompt: "a", verify: "true" },
          { id: "dup", prompt: "b", verify: "true" },
        ],
      }),
      "utf8",
    );
    assert.throws(() => loadSuiteConfig(jsonPath), /Duplicate task id/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("loadSuiteConfig warns when symlinkPaths includes node_modules inside a pnpm workspace", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agent-ablate-pnpm-warn-"));
  let captured = "";
  const origWrite = process.stderr.write.bind(process.stderr);
  process.stderr.write = ((chunk: string | Uint8Array) => {
    captured += String(chunk);
    return true;
  }) as typeof process.stderr.write;

  try {
    fs.writeFileSync(path.join(tmp, "pnpm-workspace.yaml"), "packages:\n  - packages/*\n", "utf8");
    const yamlPath = path.join(tmp, "suite.yaml");
    fs.writeFileSync(
      yamlPath,
      [
        "name: pnpm-warn-test",
        "repo: .",
        "symlinkPaths: [node_modules]",
        "tasks:",
        "  - id: t1",
        "    prompt: 'hi'",
        "    verify: 'true'",
      ].join("\n"),
      "utf8",
    );
    loadSuiteConfig(yamlPath);
    assert.match(captured, /symlinks node_modules inside a pnpm workspace/);
  } finally {
    process.stderr.write = origWrite;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
