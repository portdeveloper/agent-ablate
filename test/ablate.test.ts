import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  buildAblationPlan,
  classifyAblationVerdict,
  rebuildMarkdownWithoutSection,
  sliceMarkdownSections,
} from "../src/ablate.js";
import type { ArmSummary } from "../src/types.js";

test("sliceMarkdownSections preserves YAML frontmatter, H1 preamble, and ignores headings inside code fences", () => {
  const md = [
    "---",
    "name: zod-v4",
    "description: Zod v4 migration guide",
    "---",
    "",
    "# Zod v4 Skill",
    "General intro.",
    "",
    "## Error Customization",
    "Use `{ error: ... }` instead of `message`.",
    "```bash",
    "## Not a heading inside fence",
    "echo ok",
    "```",
    "",
    "## Top-Level Formats",
    "Use `z.email()` instead of `z.string().email()`.",
    "",
    "## Dead Weight",
    "Always write clean code.",
    "",
  ].join("\n");

  const sliced = sliceMarkdownSections(md, 2);
  assert.match(sliced.frontmatter, /name: zod-v4/);
  assert.match(sliced.preamble, /# Zod v4 Skill/);
  assert.deepEqual(
    sliced.sections.map((s) => s.name),
    ["Error Customization", "Top-Level Formats", "Dead Weight"],
  );

  const withoutSecond = rebuildMarkdownWithoutSection(sliced, 1);
  assert.match(withoutSecond, /name: zod-v4/);
  assert.match(withoutSecond, /## Error Customization/);
  assert.match(withoutSecond, /## Not a heading inside fence/);
  assert.doesNotMatch(withoutSecond, /## Top-Level Formats/);
  assert.match(withoutSecond, /## Dead Weight/);
});

test("buildAblationPlan auto-selects per-skill LOO for skill bundles and section LOO for single files", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agent-ablate-ablate-"));
  try {
    const skillsDir = path.join(tmp, "skills");
    fs.mkdirSync(path.join(skillsDir, "alpha"), { recursive: true });
    fs.mkdirSync(path.join(skillsDir, "beta"), { recursive: true });
    fs.writeFileSync(
      path.join(skillsDir, "alpha", "SKILL.md"),
      "---\nname: alpha\n---\n\n## Rule A\nDo A\n",
    );
    fs.writeFileSync(
      path.join(skillsDir, "beta", "SKILL.md"),
      "---\nname: beta\n---\n\n## Rule B\nDo B\n",
    );

    const bundlePlan = buildAblationPlan({
      target: skillsDir,
      agent: "claude",
      cwd: tmp,
    });
    assert.equal(bundlePlan.kind, "skill");
    assert.deepEqual(
      bundlePlan.arms.map((a) => a.id),
      ["full", "without-alpha", "without-beta"],
    );
    assert.equal(bundlePlan.arms[1].skills.length, 1);
    assert.equal(bundlePlan.arms[1].skills[0].name, "beta");

    const singleSkillPlan = buildAblationPlan({
      target: path.join(skillsDir, "alpha"),
      agent: "claude",
      cwd: tmp,
    });
    assert.equal(singleSkillPlan.kind, "section");
    assert.deepEqual(
      singleSkillPlan.arms.map((a) => a.id),
      ["full", "without-rule-a"],
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("classifyAblationVerdict tags Essential, Helpful, Dead weight, Harmful, and guards timeouts", () => {
  const base: ArmSummary = {
    armId: "full",
    label: "full",
    agent: "claude",
    hasSkills: false,
    totalTrials: 4,
    passedTrials: 3,
    timedOutTrials: 0,
    passRate: 0.75,
    skillTriggerCount: 0,
    skillTriggerRate: null,
    expectedSkillMatchRate: null,
    avgInputTokens: 2000,
    avgOutputTokens: 400,
    avgCachedInputTokens: 6000,
    avgTotalTokens: 10000,
    cacheHitRate: 0.75,
    avgTurns: 3,
    avgWallTimeMs: 2000,
    totalCostUsd: 0.1,
    avgCostUsd: 0.025,
  };

  // Dropping essential section lowers pass rate
  assert.equal(classifyAblationVerdict(base, { ...base, passRate: 0.5 }), "essential");
  // Dropping helpful efficiency section increases tokens/wall time by >=20% (and >=2s) at equal pass rate
  assert.equal(classifyAblationVerdict(base, { ...base, passRate: 0.75, avgTotalTokens: 13000 }), "helpful");
  assert.equal(classifyAblationVerdict(base, { ...base, passRate: 0.75, avgWallTimeMs: 4500 }), "helpful");
  // Dropping dead weight keeps pass rate & similar tokens
  assert.equal(classifyAblationVerdict(base, { ...base, passRate: 0.75, avgTotalTokens: 9600 }), "dead-weight");
  // Dropping harmful section improves pass rate
  assert.equal(classifyAblationVerdict(base, { ...base, passRate: 1.0 }), "harmful");
  // Dropping bloated section preserves pass rate while cutting >=15% tokens
  assert.equal(classifyAblationVerdict(base, { ...base, passRate: 0.75, avgTotalTokens: 8000 }), "harmful");
  // Timed-out arm must NOT be misclassified as harmful due to missing token telemetry
  assert.equal(
    classifyAblationVerdict(base, { ...base, passRate: 0.75, avgTotalTokens: 5000, timedOutTrials: 1 }),
    "dead-weight",
  );
});

test("sliceMarkdownSections tracks fence length so 4-backtick fences do not close on inner 3-backtick fences", () => {
  const md = [
    "# Doc",
    "",
    "## Real Section 1",
    "````markdown",
    "```bash",
    "echo hi",
    "```",
    "## Not A Real Heading Inside 4-Backtick Fence",
    "````",
    "",
    "## Real Section 2",
    "Done.",
    "",
  ].join("\n");

  const sliced = sliceMarkdownSections(md, 2);
  assert.deepEqual(
    sliced.sections.map((s) => s.name),
    ["Real Section 1", "Real Section 2"],
  );
});
