import fs from "node:fs";
import path from "node:path";
import { classifyAblationVerdict } from "./ablate.js";
import { getAdapter } from "./adapters/index.js";
import { injectArmIntoWorktree } from "./inject.js";
import { saveFailureBundle, writeReportArtifacts } from "./report.js";
import type {
  ArmSpec,
  ArmSummary,
  CommandKind,
  ReportData,
  RunOptions,
  SuiteConfig,
  TaskSpec,
  TrialResult,
} from "./types.js";
import { runVerifier } from "./verifier.js";
import {
  captureWorktreeDiff,
  createWorktree,
  createWorktreeRoot,
  resolveGitCommit,
} from "./worktree.js";

export interface ExecuteSuiteParams {
  suite: SuiteConfig;
  arms: ArmSpec[];
  command: CommandKind;
  controlArmId: string;
  options: RunOptions;
  ablationTarget?: string;
}

interface Job {
  arm: ArmSpec;
  task: TaskSpec;
  trial: number;
}

export function generateRunId(command: CommandKind): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    "-",
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
  ].join("");
  const rand = Math.random().toString(36).slice(2, 6);
  return `${stamp}-${command}-${rand}`;
}

export function aggregateArmSummaries(
  arms: ArmSpec[],
  trials: TrialResult[],
  controlArmId: string,
  command: CommandKind,
): ArmSummary[] {
  const summaries: ArmSummary[] = arms.map((arm) => {
    const armTrials = trials.filter((t) => t.armId === arm.id);
    const totalTrials = armTrials.length;
    const passedTrials = armTrials.filter((t) => t.passed).length;
    const timedOutTrials = armTrials.filter((t) => t.adapter.timedOut).length;
    const passRate = totalTrials > 0 ? passedTrials / totalTrials : 0;
    const hasSkills = arm.skills.length > 0;

    const skillTriggerCount = armTrials.filter((t) => t.anySkillTriggered).length;
    const skillTriggerRate = hasSkills && totalTrials > 0 ? skillTriggerCount / totalTrials : null;

    const expectedTrials = armTrials.filter((t) => t.expectedSkillMatched !== null);
    const expectedSkillMatchRate =
      hasSkills && expectedTrials.length > 0
        ? expectedTrials.filter((t) => t.expectedSkillMatched === true).length / expectedTrials.length
        : null;

    // Exclude timed-out trials with incomplete telemetry (non-zero exit or 0 tokens) from
    // token/cost averages so killed runs with partial streaming telemetry cannot distort averages.
    const telemetryTrials = armTrials.filter(
      (t) => !(t.adapter.timedOut && (t.adapter.exitCode !== 0 || t.adapter.usage.totalTokens === 0)),
    );
    const telemetryCount = telemetryTrials.length;

    const sumInput = telemetryTrials.reduce((acc, t) => acc + t.adapter.usage.inputTokens, 0);
    const sumOutput = telemetryTrials.reduce((acc, t) => acc + t.adapter.usage.outputTokens, 0);
    const sumCached = telemetryTrials.reduce((acc, t) => acc + t.adapter.usage.cachedInputTokens, 0);
    const sumCacheCreation = telemetryTrials.reduce(
      (acc, t) => acc + t.adapter.usage.cacheCreationTokens,
      0,
    );
    const sumTotalTokens = telemetryTrials.reduce((acc, t) => acc + t.adapter.usage.totalTokens, 0);
    const sumTurns = telemetryTrials.reduce((acc, t) => acc + t.adapter.turns, 0);
    const sumWall = armTrials.reduce((acc, t) => acc + t.adapter.wallTimeMs, 0);
    const totalCostUsd = telemetryTrials.reduce((acc, t) => acc + (t.adapter.costUsd ?? 0), 0);

    const inputDenom = sumInput + sumCached + sumCacheCreation;
    const cacheHitRate = inputDenom > 0 ? sumCached / inputDenom : 0;

    return {
      armId: arm.id,
      label: arm.label,
      agent: arm.agent,
      model: arm.model,
      hasSkills,
      totalTrials,
      passedTrials,
      timedOutTrials,
      telemetryCount,
      passRate,
      skillTriggerCount,
      skillTriggerRate,
      expectedSkillMatchRate,
      avgInputTokens: telemetryCount > 0 ? sumInput / telemetryCount : 0,
      avgOutputTokens: telemetryCount > 0 ? sumOutput / telemetryCount : 0,
      avgCachedInputTokens: telemetryCount > 0 ? sumCached / telemetryCount : 0,
      avgTotalTokens: telemetryCount > 0 ? sumTotalTokens / telemetryCount : 0,
      cacheHitRate,
      avgTurns: telemetryCount > 0 ? sumTurns / telemetryCount : 0,
      avgWallTimeMs: totalTrials > 0 ? sumWall / totalTrials : 0,
      totalCostUsd: Number(totalCostUsd.toFixed(6)),
      avgCostUsd: telemetryCount > 0 ? Number((totalCostUsd / telemetryCount).toFixed(6)) : 0,
      ablationUnit: arm.ablationUnit,
      ablationKind: arm.ablationKind,
    };
  });

  const defaultControl = summaries.find((s) => s.armId === controlArmId) ?? summaries[0];
  if (defaultControl) {
    for (const s of summaries) {
      const perAgentBaseline =
        command === "run"
          ? summaries.find((c) => c.armId === `baseline-${s.agent}`)
          : undefined;
      const control = perAgentBaseline ?? defaultControl;
      if (s.armId === control.armId) continue;
      s.deltaPassRate = s.passRate - control.passRate;
      s.deltaTokens = s.avgTotalTokens - control.avgTotalTokens;
      s.deltaCostUsd = Number((s.avgCostUsd - control.avgCostUsd).toFixed(6));
      if (command === "ablate" && s.ablationUnit) {
        s.ablationVerdict = classifyAblationVerdict(control, s);
      }
    }
  }

  return summaries;
}

export async function executeSuite(params: ExecuteSuiteParams): Promise<ReportData> {
  const { suite, arms, command, controlArmId, options } = params;
  const runId = generateRunId(command);
  const commitCache = new Map<string, string>();
  const resolveRef = (ref: string): string => {
    const cached = commitCache.get(ref);
    if (cached) return cached;
    const sha = resolveGitCommit(suite.repo, ref);
    commitCache.set(ref, sha);
    return sha;
  };
  // Validate default ref and all per-task refs up front before launching workers
  resolveRef(suite.ref);
  for (const task of suite.tasks) {
    if (task.ref) resolveRef(task.ref);
  }
  const worktreeRoot = createWorktreeRoot(runId);

  fs.mkdirSync(options.outDir, { recursive: true });

  const jobs: Job[] = [];
  for (const arm of arms) {
    for (const task of suite.tasks) {
      for (let trial = 1; trial <= options.trials; trial++) {
        jobs.push({ arm, task, trial });
      }
    }
  }

  const results: TrialResult[] = new Array(jobs.length);
  let cursor = 0;
  let completed = 0;
  const concurrency = Math.max(1, Math.min(options.concurrency, jobs.length || 1));

  const log = (msg: string) => {
    if (!options.quiet) {
      process.stderr.write(`${msg}\n`);
    }
  };

  log(
    `[agent-ablate] ${command} "${suite.name}": ${arms.length} arm(s) × ${suite.tasks.length} task(s) × ${options.trials} trial(s) = ${jobs.length} run(s) (concurrency=${concurrency})`,
  );

  const worker = async () => {
    while (true) {
      const idx = cursor++;
      if (idx >= jobs.length) break;
      const job = jobs[idx];
      const result = await executeSingleTrial({
        suite,
        commitSha: resolveRef(job.task.ref ?? suite.ref),
        worktreeRoot,
        job,
        options,
      });
      results[idx] = result;
      completed += 1;
      const status = result.passed ? "PASS" : "FAIL";
      const trigNote =
        job.arm.skills.length > 0
          ? ` skills=[${result.triggeredSkills.join(",") || "none"}]`
          : "";
      log(
        `[${completed}/${jobs.length}] ${status} arm=${job.arm.id} task=${job.task.id} trial=${job.trial} (${(result.adapter.wallTimeMs / 1000).toFixed(1)}s)${trigNote}`,
      );
    }
  };

  try {
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
  } finally {
    try {
      fs.rmSync(worktreeRoot, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors on temp root
    }
  }

  const sanitizeReportPath = (p: string | undefined): string | undefined => {
    if (!p) return undefined;
    if (!path.isAbsolute(p)) return p;
    const rel = path.relative(process.cwd(), p);
    if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) {
      return rel.split(path.sep).join("/");
    }
    return p;
  };

  const armSummaries = aggregateArmSummaries(arms, results, controlArmId, command);
  const report: ReportData = {
    version: "0.2.2",
    command,
    runId,
    timestamp: new Date().toISOString(),
    suiteName: suite.name,
    suitePath: sanitizeReportPath(suite.suitePath) ?? suite.suitePath,
    controlArmId,
    arms: armSummaries,
    trials: results,
    ablationTarget: sanitizeReportPath(params.ablationTarget),
    outDir: sanitizeReportPath(options.outDir) ?? options.outDir,
  };

  writeReportArtifacts(report, suite, options.outDir);
  return report;
}

async function executeSingleTrial(params: {
  suite: SuiteConfig;
  commitSha: string;
  worktreeRoot: string;
  job: Job;
  options: RunOptions;
}): Promise<TrialResult> {
  const { suite, commitSha, worktreeRoot, job, options } = params;
  const { arm, task, trial } = job;

  const wt = await createWorktree({
    repo: suite.repo,
    commitSha,
    rootDir: worktreeRoot,
    label: `${arm.id}-${task.id}-t${trial}`,
    symlinkPaths: suite.symlinkPaths,
    setupCommand: suite.setup,
    setupTimeoutMs: suite.setupTimeoutSec ? suite.setupTimeoutSec * 1000 : undefined,
  });

  try {
    const injection = injectArmIntoWorktree(wt.dir, arm, {
      rawPaths: options.rawPaths,
      stripExisting: true,
      worktreeRoot: wt.worktreeRoot,
    });

    const adapter = getAdapter(arm.agent);
    const timeoutMs = (task.timeoutSec ?? options.timeoutSec) * 1000;

    const adapterResult = await adapter.run({
      worktreeDir: wt.dir,
      prompt: task.prompt,
      model: arm.model,
      timeoutMs,
      maxBudgetUsd: options.maxBudgetUsd,
      allowUserConfig: options.allowUserConfig,
      permissionMode: options.permissionMode,
      sandboxMode: options.sandboxMode,
      injectedSkillPaths: injection.skillFilePaths,
      pricing: suite.pricing,
    });

    const verifyResult = await runVerifier(wt.dir, task.verify, timeoutMs, {
      AGENT_ABLATE_SUITE_DIR: suite.suiteDir,
    });

    const excludeFromDiff = [
      ...injection.injectedPaths,
      ...injection.strippedPaths,
      ...suite.symlinkPaths,
    ];
    const { diffStat, gitDiff } = captureWorktreeDiff(wt.dir, excludeFromDiff);

    const triggeredSet = new Set(adapterResult.triggeredSkills.map((s) => s.toLowerCase()));
    const anySkillTriggered = triggeredSet.size > 0;
    let expectedSkillMatched: boolean | null = null;
    if (arm.skills.length > 0 && task.expectedSkills.length > 0) {
      expectedSkillMatched = task.expectedSkills.every((exp) => triggeredSet.has(exp.toLowerCase()));
    }

    const trialResult: TrialResult = {
      armId: arm.id,
      taskId: task.id,
      trial,
      agent: arm.agent,
      model: adapterResult.modelUsed ?? arm.model,
      passed: verifyResult.passed,
      expectedSkills: task.expectedSkills,
      triggeredSkills: adapterResult.triggeredSkills,
      anySkillTriggered,
      expectedSkillMatched,
      adapter: adapterResult,
      verify: verifyResult,
      diffStat,
      gitDiff,
    };

    if (!trialResult.passed) {
      trialResult.failureDir = saveFailureBundle(options.outDir, trialResult);
    }

    return trialResult;
  } finally {
    wt.cleanup();
  }
}
