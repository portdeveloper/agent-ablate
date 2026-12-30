import assert from "node:assert/strict";
import test from "node:test";
import { estimateCostUsd, lookupModelPricing } from "../src/pricing.js";
import { formatMarkdownReport, formatTerminalReport } from "../src/report.js";
import { aggregateArmSummaries } from "../src/runner.js";
import type { ArmSpec, ReportData, TrialResult } from "../src/types.js";

test("pricing uses $5/$0.50/$25 for Opus 4.5+/5.x and $15/$1.50/$75 for Opus 4.0/4.1", () => {
  for (const model of [
    "claude-opus-5-6",
    "claude-opus-5-5",
    "claude-opus-4-6",
    "claude-opus-4-5-20251101",
    "opus",
  ]) {
    const p = lookupModelPricing(model);
    assert.ok(p, `expected pricing for ${model}`);
    assert.equal(p.inputPerMillion, 5, `${model} input rate`);
    assert.equal(p.cachedInputPerMillion, 0.5, `${model} cached input rate`);
    assert.equal(p.outputPerMillion, 25, `${model} output rate`);
  }

  for (const model of ["claude-opus-4-0", "claude-opus-4-1-20250805", "claude-opus-4-20250514"]) {
    const p = lookupModelPricing(model);
    assert.ok(p, `expected pricing for ${model}`);
    assert.equal(p.inputPerMillion, 15, `${model} input rate`);
    assert.equal(p.cachedInputPerMillion, 1.5, `${model} cached input rate`);
    assert.equal(p.outputPerMillion, 75, `${model} output rate`);
  }

  // Verify 1M cache write on claude-opus-5-6 is $6.25 (5 * 1.25)
  const cost = estimateCostUsd(
    {
      inputTokens: 0,
      cachedInputTokens: 1_000_000,
      cacheCreationTokens: 1_000_000,
      outputTokens: 0,
      totalTokens: 2_000_000,
      cacheHitRate: 0.5,
    },
    "claude-opus-5-6",
  );
  assert.equal(cost, 6.75);
});

test("aggregateArmSummaries excludes partial-token timed-out runs and reports Avg Cost + timeout badges", () => {
  const arms: ArmSpec[] = [
    { id: "full", label: "full", agent: "claude", skills: [] },
    {
      id: "without-pipe",
      label: 'without "A | B"',
      agent: "claude",
      skills: [],
      ablationUnit: "A | B",
      ablationKind: "section",
    },
  ];

  const mkTrial = (
    armId: string,
    taskId: string,
    opts: { passed: boolean; timedOut: boolean; exitCode: number; tokens: number; cost: number },
  ): TrialResult => ({
    armId,
    taskId,
    trial: 1,
    agent: "claude",
    model: "claude-opus-5-6",
    passed: opts.passed,
    expectedSkills: [],
    triggeredSkills: [],
    anySkillTriggered: false,
    expectedSkillMatched: null,
    adapter: {
      exitCode: opts.exitCode,
      timedOut: opts.timedOut,
      wallTimeMs: opts.timedOut ? 240_000 : 30_000,
      turns: 5,
      usage: {
        inputTokens: opts.tokens,
        cachedInputTokens: 0,
        cacheCreationTokens: 0,
        outputTokens: 0,
        totalTokens: opts.tokens,
        cacheHitRate: 0,
      },
      costUsd: opts.cost,
      costEstimated: opts.timedOut,
      modelUsed: "claude-opus-5-6",
      triggeredSkills: [],
      rawEvents: "",
      stderr: "",
    },
    verify: { passed: opts.passed, exitCode: opts.passed ? 0 : 1, timedOut: false, wallTimeMs: 500, output: "" },
    diffStat: "",
    gitDiff: "",
  });

  const trials: TrialResult[] = [
    mkTrial("full", "t1", { passed: true, timedOut: false, exitCode: 0, tokens: 100_000, cost: 0.4 }),
    mkTrial("full", "t2", { passed: true, timedOut: false, exitCode: 0, tokens: 100_000, cost: 0.4 }),
    // One completed run (cost $0.50, 120k tokens) + one partial-token killed timeout (exitCode 143, 40k tokens, $0.20)
    mkTrial("without-pipe", "t1", { passed: true, timedOut: false, exitCode: 0, tokens: 120_000, cost: 0.5 }),
    mkTrial("without-pipe", "t2", { passed: false, timedOut: true, exitCode: 143, tokens: 40_000, cost: 0.2 }),
  ];

  const summaries = aggregateArmSummaries(arms, trials, "full", "ablate");
  const full = summaries[0];
  const ablated = summaries[1];

  assert.equal(full.telemetryCount, 2);
  assert.equal(full.avgCostUsd, 0.4);
  assert.equal(full.totalCostUsd, 0.8);

  // Killed timeout with partial tokens MUST be excluded from telemetry averages!
  assert.equal(ablated.timedOutTrials, 1);
  assert.equal(ablated.telemetryCount, 1);
  assert.equal(ablated.avgTotalTokens, 120_000);
  assert.equal(ablated.avgCostUsd, 0.5);
  assert.equal(ablated.totalCostUsd, 0.5);
  assert.equal(ablated.deltaCostUsd, 0.1);

  const report: ReportData = {
    version: "0.2.2",
    command: "ablate",
    runId: "test-run",
    timestamp: "2026-12-30T00:00:00.000Z",
    suiteName: "demo",
    suitePath: "demo.yaml",
    controlArmId: "full",
    arms: summaries,
    trials,
    outDir: "out",
  };

  const md = formatMarkdownReport(report);
  assert.match(md, /\| Avg Cost \|/);
  assert.doesNotMatch(md, /\| Total Cost \|/);
  assert.match(md, /\$0\.4000/);
  assert.match(md, /\$0\.5000/);
  assert.match(md, /\[1 TO\]/);
  assert.match(md, /without "A \\\| B"/);

  const term = formatTerminalReport(report);
  assert.match(term, /Avg Cost/);
  assert.match(term, /\$0\.4000/);
  assert.match(term, /\$0\.5000/);
  assert.match(term, /\[1 TO\]/);
});
