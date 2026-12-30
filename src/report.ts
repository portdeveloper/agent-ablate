import fs from "node:fs";
import path from "node:path";
import type { ArmSummary, ReportData, SuiteConfig, TrialResult } from "./types.js";

function pct(ratio: number | null | undefined): string {
  if (ratio === null || ratio === undefined || !Number.isFinite(ratio)) return "—";
  return `${(ratio * 100).toFixed(1)}%`;
}

function signedPct(delta: number | undefined): string {
  if (delta === undefined || !Number.isFinite(delta)) return "—";
  const val = (delta * 100).toFixed(1);
  if (delta > 0.0001) return `+${val}pp`;
  if (delta < -0.0001) return `${val}pp`;
  return "0.0pp";
}

function fmtTokens(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(Math.round(n));
}

function fmtSec(ms: number): string {
  return `${(ms / 1_000).toFixed(1)}s`;
}

function fmtUsd(usd: number): string {
  if (!Number.isFinite(usd) || usd <= 0) return "$0.000";
  if (usd >= 1) return `$${usd.toFixed(2)}`;
  return `$${usd.toFixed(4)}`;
}

function fmtVerdict(arm: ArmSummary): string {
  if (!arm.ablationVerdict) return "control";
  switch (arm.ablationVerdict) {
    case "essential":
      return "ESSENTIAL";
    case "helpful":
      return "HELPFUL";
    case "dead-weight":
      return "DEAD WEIGHT";
    case "harmful":
      return "HARMFUL";
  }
}

function escapeMdCell(text: string): string {
  return text.replace(/\|/g, "\\|");
}

function fmtPassRateCell(a: ArmSummary): string {
  const base = `${a.passedTrials}/${a.totalTrials} (${pct(a.passRate)})`;
  return a.timedOutTrials > 0 ? `${base} [${a.timedOutTrials} TO]` : base;
}

function padCell(text: string, width: number, align: "left" | "right" = "left"): string {
  if (text.length >= width) return text;
  const pad = " ".repeat(width - text.length);
  return align === "right" ? `${pad}${text}` : `${text}${pad}`;
}

export function formatTerminalReport(report: ReportData): string {
  const isAblate = report.command === "ablate";
  const headers = [
    "Arm",
    "Agent",
    "Pass Rate",
    "Delta",
    "Skill Trig",
    "Tokens (Cache)",
    "Turns",
    "Wall",
    "Avg Cost",
    ...(isAblate ? ["Verdict"] : []),
  ];

  const rows = report.arms.map((a) => [
    a.label,
    a.model ? `${a.agent}:${a.model}` : a.agent,
    fmtPassRateCell(a),
    a.armId === report.controlArmId || a.deltaPassRate === undefined
      ? "base"
      : signedPct(a.deltaPassRate),
    a.hasSkills ? pct(a.skillTriggerRate) : "—",
    `${fmtTokens(a.avgTotalTokens)} (${pct(a.cacheHitRate)})`,
    a.avgTurns.toFixed(1),
    fmtSec(a.avgWallTimeMs),
    fmtUsd(a.avgCostUsd),
    ...(isAblate ? [fmtVerdict(a)] : []),
  ]);

  const widths = headers.map((h, i) =>
    Math.max(h.length, ...rows.map((r) => r[i].length)),
  );

  const sep = widths.map((w) => "-".repeat(w)).join("  ");
  const lines: string[] = [];
  lines.push("");
  lines.push(`agent-ablate ${report.command} — ${report.suiteName} (${report.runId})`);
  if (report.ablationTarget) {
    lines.push(`Ablation target: ${report.ablationTarget}`);
  }
  lines.push("");
  lines.push(headers.map((h, i) => padCell(h, widths[i], i >= 2 && i <= 8 ? "right" : "left")).join("  "));
  lines.push(sep);
  for (const row of rows) {
    lines.push(row.map((cell, i) => padCell(cell, widths[i], i >= 2 && i <= 8 ? "right" : "left")).join("  "));
  }
  lines.push("");
  lines.push(`Artifacts saved to: ${report.outDir}`);
  const failCount = report.trials.filter((t) => !t.passed).length;
  if (failCount > 0) {
    lines.push(`Failure harvest (${failCount} failed trials): ${path.join(report.outDir, "holes.md")}`);
  }
  lines.push("");
  return lines.join("\n");
}

export function formatMarkdownReport(report: ReportData): string {
  const isAblate = report.command === "ablate";
  const lines: string[] = [];
  lines.push(`# agent-ablate ${report.command} report — \`${report.suiteName}\``);
  lines.push("");
  lines.push(`- **Run ID:** \`${report.runId}\``);
  lines.push(`- **Timestamp:** ${report.timestamp}`);
  lines.push(`- **Suite:** \`${report.suitePath}\``);
  if (report.ablationTarget) {
    lines.push(`- **Ablation target:** \`${report.ablationTarget}\``);
  }
  lines.push("");

  // Summary table
  const headers = [
    "Arm",
    "Agent",
    "Pass Rate",
    "Delta",
    "Skill Trigger",
    "Avg Tokens",
    "Cache Hit %",
    "Avg Turns",
    "Avg Wall",
    "Avg Cost",
    ...(isAblate ? ["Verdict"] : []),
  ];
  lines.push(`| ${headers.join(" | ")} |`);
  lines.push(`| ${headers.map(() => "---").join(" | ")} |`);

  for (const a of report.arms) {
    const cells = [
      escapeMdCell(a.label),
      escapeMdCell(a.model ? `${a.agent} (\`${a.model}\`)` : a.agent),
      fmtPassRateCell(a),
      a.armId === report.controlArmId || a.deltaPassRate === undefined
        ? "control"
        : signedPct(a.deltaPassRate),
      a.hasSkills ? pct(a.skillTriggerRate) : "—",
      fmtTokens(a.avgTotalTokens),
      pct(a.cacheHitRate),
      a.avgTurns.toFixed(1),
      fmtSec(a.avgWallTimeMs),
      fmtUsd(a.avgCostUsd),
      ...(isAblate ? [`**${fmtVerdict(a)}**`] : []),
    ];
    lines.push(`| ${cells.join(" | ")} |`);
  }

  // Per-task matrix
  const taskIds = Array.from(new Set(report.trials.map((t) => t.taskId)));
  lines.push("");
  lines.push("## Per-Task Results");
  lines.push("");
  lines.push(`| Task | ${report.arms.map((a) => escapeMdCell(a.label)).join(" | ")} |`);
  lines.push(`| --- | ${report.arms.map(() => "---").join(" | ")} |`);

  for (const taskId of taskIds) {
    const cells = report.arms.map((arm) => {
      const armTrials = report.trials.filter((t) => t.armId === arm.armId && t.taskId === taskId);
      const passed = armTrials.filter((t) => t.passed).length;
      const trig = armTrials.filter((t) => t.anySkillTriggered).length;
      const status =
        passed === armTrials.length
          ? "PASS"
          : passed === 0
            ? "FAIL"
            : `${passed}/${armTrials.length}`;
      if (arm.hasSkills) {
        return `${status} (trig ${trig}/${armTrials.length})`;
      }
      return status;
    });
    lines.push(`| \`${taskId}\` | ${cells.join(" | ")} |`);
  }

  if (isAblate) {
    const essentials = report.arms.filter((a) => a.ablationVerdict === "essential");
    const helpful = report.arms.filter((a) => a.ablationVerdict === "helpful");
    const dead = report.arms.filter((a) => a.ablationVerdict === "dead-weight");
    const harmful = report.arms.filter((a) => a.ablationVerdict === "harmful");

    lines.push("");
    lines.push("## Ablation Summary");
    lines.push("");
    lines.push(
      `- **Essential (${essentials.length}):** ${essentials.map((a) => `\`${a.ablationUnit}\``).join(", ") || "none"}`,
    );
    lines.push(
      `- **Helpful / Efficiency (${helpful.length}):** ${helpful.map((a) => `\`${a.ablationUnit}\``).join(", ") || "none"}`,
    );
    lines.push(
      `- **Dead weight (${dead.length}):** ${dead.map((a) => `\`${a.ablationUnit}\``).join(", ") || "none"}`,
    );
    lines.push(
      `- **Harmful (${harmful.length}):** ${harmful.map((a) => `\`${a.ablationUnit}\``).join(", ") || "none"}`,
    );
  }

  lines.push("");
  return lines.join("\n");
}

function tailLines(text: string, maxLines: number): string {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length <= maxLines) return text.trim();
  return `... (${lines.length - maxLines} earlier lines omitted)\n${lines.slice(-maxLines).join("\n")}`;
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars)}\n... (truncated ${text.length - maxChars} chars; see full git.diff)`;
}

/**
 * Generates the deterministic `holes.md` failure-harvesting digest to directly drive
 * the "holes & mold" AGENTS.md / SKILL.md authoring loop.
 */
export function formatHolesDigest(report: ReportData, suite: SuiteConfig): string {
  const failures = report.trials.filter((t) => !t.passed);
  const lines: string[] = [];
  lines.push(`# Holes Digest — \`${report.suiteName}\` (${report.runId})`);
  lines.push("");
  lines.push(
    `Deterministic failure harvest: **${failures.length}** failed trial(s) out of **${report.trials.length}** total.`,
  );
  lines.push("");

  if (failures.length === 0) {
    lines.push("No failures recorded in this run. Every task passed deterministic verification.");
    lines.push("");
    return lines.join("\n");
  }

  const taskMap = new Map(suite.tasks.map((t) => [t.id, t]));
  const byTask = new Map<string, TrialResult[]>();
  for (const f of failures) {
    const list = byTask.get(f.taskId) ?? [];
    list.push(f);
    byTask.set(f.taskId, list);
  }

  for (const [taskId, taskFailures] of byTask.entries()) {
    const task = taskMap.get(taskId);
    lines.push(`## Task: \`${taskId}\` (${taskFailures.length} failed trial${taskFailures.length === 1 ? "" : "s"})`);
    lines.push("");
    if (task) {
      lines.push("**Prompt:**");
      lines.push("");
      lines.push(`> ${task.prompt.replace(/\r?\n/g, "\n> ")}`);
      lines.push("");
    }

    for (const f of taskFailures) {
      lines.push(`### Arm \`${f.armId}\` — trial ${f.trial} (${f.agent}${f.model ? `:${f.model}` : ""})`);
      lines.push("");
      lines.push(
        `- **Verifier:** exit ${f.verify.exitCode}${f.verify.timedOut ? " (TIMED OUT)" : ""}${f.verify.failedCommand ? ` on \`${f.verify.failedCommand}\`` : ""}`,
      );
      if (f.expectedSkills.length > 0 || f.triggeredSkills.length > 0) {
        lines.push(
          `- **Skills:** expected [${f.expectedSkills.join(", ") || "none"}] | triggered [${f.triggeredSkills.join(", ") || "none"}]`,
        );
      }
      if (f.adapter.error) {
        lines.push(`- **Adapter error:** ${f.adapter.error}`);
      }
      if (f.failureDir) {
        lines.push(`- **Artifacts:** \`${f.failureDir}\``);
      }

      if (f.verify.output.trim()) {
        lines.push("");
        lines.push("**Verifier output (tail):**");
        lines.push("```text");
        lines.push(tailLines(f.verify.output, 40));
        lines.push("```");
      }

      if (f.diffStat.trim()) {
        lines.push("");
        lines.push("**Agent diff stat:**");
        lines.push("```text");
        lines.push(f.diffStat.trim());
        lines.push("```");
      } else {
        lines.push("");
        lines.push("_Agent produced no repository diff._");
      }

      if (f.gitDiff.trim()) {
        lines.push("");
        lines.push("**Agent diff excerpt:**");
        lines.push("```diff");
        lines.push(truncateText(f.gitDiff.trim(), 3_000));
        lines.push("```");
      }
      lines.push("");
    }
  }

  return lines.join("\n");
}

export function saveFailureBundle(outDir: string, trial: TrialResult): string {
  const relDir = path.join("failures", trial.armId, `${trial.taskId}-trial-${trial.trial}`);
  const fullDir = path.join(outDir, relDir);
  fs.mkdirSync(fullDir, { recursive: true });

  fs.writeFileSync(path.join(fullDir, "git.diff"), trial.gitDiff, "utf8");
  fs.writeFileSync(path.join(fullDir, "verify.log"), trial.verify.output, "utf8");
  fs.writeFileSync(path.join(fullDir, "events.jsonl"), trial.adapter.rawEvents, "utf8");
  if (trial.adapter.stderr.trim()) {
    fs.writeFileSync(path.join(fullDir, "stderr.log"), trial.adapter.stderr, "utf8");
  }

  return relDir;
}

export function writeReportArtifacts(
  report: ReportData,
  suite: SuiteConfig,
  outDirOverride?: string,
): void {
  const targetOutDir = outDirOverride ?? report.outDir;
  fs.mkdirSync(targetOutDir, { recursive: true });

  // Strip potentially huge rawEvents/gitDiff from report.json? Keep gitDiff/rawEvents out of top-level JSON
  // only if saved to failure bundles, or keep compact telemetry in report.json so report.json stays fast to parse!
  const jsonReport: ReportData = {
    ...report,
    trials: report.trials.map((t) => ({
      ...t,
      gitDiff: t.passed ? "" : t.gitDiff,
      adapter: {
        ...t.adapter,
        rawEvents: "", // Stored in failures/.../events.jsonl when failed
      },
    })),
  };

  fs.writeFileSync(
    path.join(targetOutDir, "report.json"),
    `${JSON.stringify(jsonReport, null, 2)}\n`,
    "utf8",
  );
  fs.writeFileSync(path.join(targetOutDir, "report.md"), formatMarkdownReport(report), "utf8");
  fs.writeFileSync(path.join(targetOutDir, "holes.md"), formatHolesDigest(report, suite), "utf8");
}
