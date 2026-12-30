#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { buildAblationPlan } from "./ablate.js";
import {
  assertAdapter,
  loadSuiteConfig,
  parseCompareArmSpec,
  resolveSkillPaths,
  sanitizeSlug,
  variantToArmSpec,
} from "./config.js";
import { initSuiteFromCommits } from "./init.js";
import { formatTerminalReport } from "./report.js";
import { executeSuite, generateRunId } from "./runner.js";
import type { AdapterId, ArmSpec, RunOptions } from "./types.js";

const VERSION = "0.2.2";

const HELP_TEXT = `agent-ablate v${VERSION} — Deterministic A/B and ablation eval CLI for AGENTS.md & SKILL.md

Usage:
  agent-ablate init [repo-dir] [--from-commits <n>] [options]
  agent-ablate run <suite.yaml> [options]
  agent-ablate compare <suite.yaml> [variantNames...] [options]
  agent-ablate ablate <suite.yaml> --target <file-or-dir> [options]

Commands:
  init      Auto-generate a PR-replay agent-ablate.yaml from recent git commits
  run       Run baseline vs. AGENTS.md / SKILL.md (or declared YAML variants)
  compare   Compare two or more arms (AGENTS.md vs. SKILL.md, Claude vs. Codex, models)
  ablate    Leave-One-Out ablation by H2 section (single file) or per skill (bundle)

Options:
  --from-commits <n>      Number of recent commits to turn into tasks in 'init' (default: 5)
  --grep <regex>          Filter commit subjects by regex in 'init'
  --max-scan <n>          Maximum git commits to inspect in 'init' (default: 200)
  --force                 Overwrite existing output file in 'init'
  --agent <list>          Adapter(s): claude, codex, or claude,codex (default: claude)
  --model <model>         Model override passed to the agent CLI
  --agents-md <path>      AGENTS.md / CLAUDE.md file for 'run' treatment arm
  --skill <path>          Skill dir, skills bundle dir, or SKILL.md (repeatable)
  --variant <name>        Named variant from suite YAML to test against baseline in 'run'
  --a <spec>              First arm for 'compare' (variant, agents-md:path, skill:path, agent:model)
  --b <spec>              Second arm for 'compare'
  --target <path>         AGENTS.md, SKILL.md, or skills dir to ablate in 'ablate'
  --heading-level <n>     Markdown heading level for section ablation (default: 2)
  --task <id>             Filter to specific task id(s) (repeatable or comma-separated)
  --trials <n>            Trials per task (default: suite.trials or 1)
  --concurrency <n>       Parallel git worktrees (default: suite.concurrency or 2)
  --timeout <sec>         Per-task timeout in seconds (default: suite.timeoutSec or 300)
  --max-budget-usd <n>    Max USD budget per Claude Code invocation
  --permission-mode <m>   Claude Code --permission-mode (default: acceptEdits)
  --sandbox <mode>        Codex --sandbox policy (default: workspace-write)
  --raw-paths             Disable adapter-native path mapping (keep literal filenames)
  --allow-user-config     Allow agent CLIs to load user-level ~/.claude or ~/.codex configs
  --out <dir>             Output directory (default: .agent-ablate/runs/<run-id>)
  --json                  Print full report JSON to stdout instead of terminal table
  --quiet                 Suppress progress logs on stderr
  -v, --version           Print version
  -h, --help              Show this help
`;

function parseOptionalNumber(val: string | undefined, flag: string): number | undefined {
  if (val === undefined) return undefined;
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) {
    throw new Error(`Invalid numeric value for --${flag}: "${val}"`);
  }
  return n;
}

function parseAgentsList(raw: string | undefined): AdapterId[] {
  if (!raw || !raw.trim()) return ["claude"];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => assertAdapter(s));
}

function buildRunOptions(
  command: "run" | "compare" | "ablate",
  suite: ReturnType<typeof loadSuiteConfig>,
  values: Record<string, unknown>,
  cwd: string,
): RunOptions {
  const trials = parseOptionalNumber(values.trials as string | undefined, "trials") ?? suite.trials;
  const concurrency =
    parseOptionalNumber(values.concurrency as string | undefined, "concurrency") ?? suite.concurrency;
  const timeoutSec =
    parseOptionalNumber(values.timeout as string | undefined, "timeout") ?? suite.timeoutSec;
  const maxBudgetUsd = parseOptionalNumber(
    values["max-budget-usd"] as string | undefined,
    "max-budget-usd",
  );
  const outFlag = values.out as string | undefined;
  const outDir = outFlag
    ? path.resolve(cwd, outFlag)
    : path.resolve(cwd, ".agent-ablate", "runs", generateRunId(command));

  return {
    trials: Math.floor(trials),
    concurrency: Math.floor(concurrency),
    timeoutSec,
    maxBudgetUsd,
    rawPaths: Boolean(values["raw-paths"]),
    allowUserConfig: Boolean(values["allow-user-config"]),
    permissionMode: values["permission-mode"] as string | undefined,
    sandboxMode: values.sandbox as string | undefined,
    outDir,
    quiet: Boolean(values.quiet),
  };
}

function filterTasks(suite: ReturnType<typeof loadSuiteConfig>, rawTaskFlags: string[] | undefined) {
  if (!rawTaskFlags || rawTaskFlags.length === 0) return suite;
  const wanted = new Set(
    rawTaskFlags
      .flatMap((v) => v.split(","))
      .map((s) => s.trim())
      .filter(Boolean),
  );
  const filtered = suite.tasks.filter((t) => wanted.has(t.id));
  if (filtered.length === 0) {
    throw new Error(
      `No tasks matched --task filter [${Array.from(wanted).join(", ")}]. Available: ${suite.tasks.map((t) => t.id).join(", ")}`,
    );
  }
  return { ...suite, tasks: filtered };
}

export async function main(argv: string[] = process.argv.slice(2), cwd: string = process.cwd()): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      agent: { type: "string" },
      model: { type: "string" },
      "from-commits": { type: "string" },
      grep: { type: "string" },
      "max-scan": { type: "string" },
      force: { type: "boolean", default: false },
      "agents-md": { type: "string" },
      skill: { type: "string", multiple: true },
      variant: { type: "string" },
      a: { type: "string" },
      b: { type: "string" },
      target: { type: "string" },
      "heading-level": { type: "string" },
      task: { type: "string", multiple: true },
      trials: { type: "string" },
      concurrency: { type: "string" },
      timeout: { type: "string" },
      "max-budget-usd": { type: "string" },
      "permission-mode": { type: "string" },
      sandbox: { type: "string" },
      "raw-paths": { type: "boolean", default: false },
      "allow-user-config": { type: "boolean", default: false },
      out: { type: "string" },
      json: { type: "boolean", default: false },
      quiet: { type: "boolean", default: false },
      version: { type: "boolean", short: "v", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });

  if (values.version) {
    process.stdout.write(`agent-ablate ${VERSION}\n`);
    return 0;
  }

  if (values.help || positionals.length === 0) {
    process.stdout.write(HELP_TEXT);
    return 0;
  }

  const command = positionals[0];
  if (command === "init") {
    const repoArg = positionals[1] ?? ".";
    const fromCommits = Math.floor(
      parseOptionalNumber(values["from-commits"] as string | undefined, "from-commits") ?? 5,
    );
    const maxScan = parseOptionalNumber(values["max-scan"] as string | undefined, "max-scan");
    const outFlag = (values.out as string | undefined) ?? "agent-ablate.yaml";
    const res = initSuiteFromCommits({
      repoDir: path.resolve(cwd, repoArg),
      outPath: path.resolve(cwd, outFlag),
      fromCommits,
      grep: values.grep as string | undefined,
      maxScan: maxScan ? Math.floor(maxScan) : undefined,
      force: Boolean(values.force),
    });

    if (values.json) {
      process.stdout.write(`${JSON.stringify(res, null, 2)}\n`);
    } else {
      const realCwd = (() => {
        try {
          return fs.realpathSync(cwd);
        } catch {
          return cwd;
        }
      })();
      const realOut = (() => {
        try {
          return fs.realpathSync(res.outPath);
        } catch {
          return res.outPath;
        }
      })();
      const relOut = path.relative(realCwd, realOut) || res.outPath;
      const primaryInstruction = res.instructionFiles[0];
      const relInstruction = primaryInstruction
        ? path.relative(realCwd, path.join(res.repoDir, primaryInstruction)) || primaryInstruction
        : "";
      process.stdout.write(
        [
          `Created ${relOut} (${res.tasksGenerated} PR-replay task${res.tasksGenerated === 1 ? "" : "s"})`,
          `  Repo:        ${res.repoDir}`,
          `  Test runner: ${res.testRunner}${res.isPnpmWorkspace ? " (pnpm workspace -> offline setup)" : ""}`,
          `  Variants:    baseline${primaryInstruction ? `, ${primaryInstruction}` : ""}${res.skillDirs.length ? `, skills (${res.skillDirs[0]})` : ""}`,
          "",
          "Next steps:",
          `  npx agent-ablate run ${relOut} --agent claude,codex`,
          ...(primaryInstruction
            ? [
                `  npx agent-ablate ablate ${relOut} --target ${relInstruction} --agent codex`,
              ]
            : []),
          "",
        ].join("\n"),
      );
    }
    return 0;
  }

  if (command !== "run" && command !== "compare" && command !== "ablate") {
    throw new Error(`Unknown command "${command}". Expected: init, run, compare, or ablate.`);
  }

  const suiteArg = positionals[1];
  if (!suiteArg) {
    throw new Error(`Missing <suite.yaml> argument for "${command}". Run \`agent-ablate --help\`.`);
  }

  const suite = filterTasks(
    loadSuiteConfig(path.resolve(cwd, suiteArg)),
    values.task as string[] | undefined,
  );
  const agents = parseAgentsList(values.agent as string | undefined);
  const model = values.model as string | undefined;
  const options = buildRunOptions(command, suite, values, cwd);

  let arms: ArmSpec[] = [];
  let controlArmId = "baseline";
  let ablationTarget: string | undefined;

  if (command === "run") {
    const agentsMdFlag = values["agents-md"] as string | undefined;
    const skillFlags = (values.skill as string[] | undefined) ?? [];
    const variantFlag = values.variant as string | undefined;

    for (const agent of agents) {
      const suffix = agents.length > 1 ? agent : "";
      const baseId = suffix ? `baseline-${suffix}` : "baseline";
      const baseLabel = suffix ? `baseline (${suffix})` : "baseline";
      arms.push({
        id: baseId,
        label: baseLabel,
        agent,
        model,
        skills: [],
      });

      if (agentsMdFlag || skillFlags.length > 0) {
        const resolvedSkills = skillFlags.length > 0 ? resolveSkillPaths(skillFlags, cwd) : [];
        const resolvedAgentsMd = agentsMdFlag ? path.resolve(cwd, agentsMdFlag) : undefined;
        const treatParts: string[] = [];
        if (agentsMdFlag) treatParts.push(path.basename(agentsMdFlag));
        if (resolvedSkills.length === 1) treatParts.push(resolvedSkills[0].name);
        else if (resolvedSkills.length > 1) treatParts.push(`${resolvedSkills.length}-skills`);
        const baseName = treatParts.join("+") || "treatment";
        arms.push({
          id: sanitizeSlug(suffix ? `${baseName}-${suffix}` : baseName),
          label: suffix ? `${baseName} (${suffix})` : baseName,
          agent,
          model,
          agentsMdPath: resolvedAgentsMd,
          skills: resolvedSkills,
        });
      } else if (variantFlag) {
        if (variantFlag !== "baseline") {
          const variant = suite.variants[variantFlag];
          if (!variant) {
            throw new Error(
              `Variant "${variantFlag}" not found in ${suite.suitePath}. Available: ${Object.keys(suite.variants).join(", ") || "none"}`,
            );
          }
          arms.push(variantToArmSpec(variantFlag, variant, agent, model, suite.suiteDir, suffix));
        }
      } else {
        const declaredNames = Object.keys(suite.variants).filter((k) => k !== "baseline");
        for (const vName of declaredNames) {
          arms.push(
            variantToArmSpec(vName, suite.variants[vName], agent, model, suite.suiteDir, suffix),
          );
        }
      }
    }
    controlArmId = arms[0].id;
  } else if (command === "compare") {
    if (agents.length > 1) {
      throw new Error(
        `\`agent-ablate compare\` takes a single default \`--agent\` (got "${agents.join(",")}"). To compare agents, use \`--a claude --b codex\` or \`agent-ablate run --agent claude,codex\`.`,
      );
    }
    const aSpec = values.a as string | undefined;
    const bSpec = values.b as string | undefined;
    const extraVariantNames = positionals.slice(2);
    const defaultAgent = agents[0];

    if (aSpec || bSpec) {
      if (!aSpec || !bSpec) {
        throw new Error("`agent-ablate compare` requires both `--a <spec>` and `--b <spec>`.");
      }
      arms = [
        parseCompareArmSpec(aSpec, suite, defaultAgent, model, cwd),
        parseCompareArmSpec(bSpec, suite, defaultAgent, model, cwd),
      ];
      if (arms[0].id === arms[1].id) {
        arms[0].id = `${arms[0].id}-a`;
        arms[1].id = `${arms[1].id}-b`;
      }
    } else if (extraVariantNames.length > 0) {
      arms = extraVariantNames.map((spec) =>
        parseCompareArmSpec(spec, suite, defaultAgent, model, cwd),
      );
    } else {
      const declared = Object.keys(suite.variants);
      if (declared.length < 2) {
        throw new Error(
          "`agent-ablate compare` requires at least 2 variants in suite YAML, positional arm names, or `--a` and `--b`.",
        );
      }
      arms = declared.map((name) =>
        variantToArmSpec(name, suite.variants[name], defaultAgent, model, suite.suiteDir),
      );
    }
    controlArmId = arms[0].id;
  } else if (command === "ablate") {
    if (agents.length > 1) {
      throw new Error(
        `\`agent-ablate ablate\` supports a single \`--agent\` per run (got "${agents.join(",")}"). Run \`ablate\` separately per agent.`,
      );
    }
    const headingLevel =
      parseOptionalNumber(values["heading-level"] as string | undefined, "heading-level") ?? 2;
    const plan = buildAblationPlan({
      target: values.target as string | undefined,
      skillPaths: values.skill as string[] | undefined,
      agent: agents[0],
      model,
      headingLevel: Math.floor(headingLevel),
      cwd,
    });
    arms = plan.arms;
    controlArmId = "full";
    ablationTarget = plan.targetDescription;
  }

  const report = await executeSuite({
    suite,
    arms,
    command,
    controlArmId,
    options,
    ablationTarget,
  });

  if (values.json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    process.stdout.write(formatTerminalReport(report));
  }

  return 0;
}

// Run when executed directly as a CLI script (resolving symlinks used by npx / npm bin)
const isDirectExecution = (() => {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
  }
})();

if (isDirectExecution) {
  main().then(
    (code) => {
      process.exitCode = code;
    },
    (err) => {
      const msg = err instanceof Error ? err.message : String(err);
      process.stderr.write(`agent-ablate error: ${msg}\n`);
      process.exitCode = 1;
    },
  );
}
