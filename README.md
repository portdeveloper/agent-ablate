# agent-ablate

[![npm version](https://img.shields.io/npm/v/agent-ablate.svg)](https://www.npmjs.com/package/agent-ablate)
[![CI](https://github.com/portdeveloper/agent-ablate/actions/workflows/ci.yml/badge.svg)](https://github.com/portdeveloper/agent-ablate/actions/workflows/ci.yml)
[![Node.js >= 22](https://img.shields.io/badge/node-%3E%3D22-brightgreen.svg)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)

**Deterministic, cross-agent A/B and Leave-One-Out ablation eval CLI for `AGENTS.md` and `SKILL.md` files.**

Measure whether your `AGENTS.md` or skills actually help **Claude Code** and **OpenAI Codex**—or silently burn 2× tokens—in hermetic `git worktree`s:

1. **Auto-scaffold** a PR-replay eval suite from your repo's real bug-fix commits (`npx agent-ablate init --from-commits 5`).
2. **A/B test** against a stripped zero-instruction baseline across Claude Code and Codex (`npx agent-ablate run`).
3. **Harvest failures** into `holes.md` + `failures/<arm>/<task>/git.diff` so you fix real failure modes instead of guessing.
4. **Ablate** one `##` section or skill at a time (`npx agent-ablate ablate`) to tag each unit as **ESSENTIAL**, **HELPFUL**, **DEAD WEIGHT**, or **HARMFUL**.

<p align="center">
  <img src="https://raw.githubusercontent.com/portdeveloper/agent-ablate/main/assets/terminal-ablate-demo.svg" alt="agent-ablate Leave-One-Out ablation output on better-auth/better-auth showing HARMFUL verdict on Important Development Notes (-63.6% tokens, 2.7x faster)" width="980" />
</p>

---

## Real-World Study: State of `AGENTS.md` Across 5 OSS Repos

**Write-up:** [most of your AGENTS.md is dead weight](https://portdeveloper.github.io/articles/most-of-your-agents-md-is-dead-weight.html)

We ran `agent-ablate` live across **324 isolated `git worktree` trials**: **180 real-world PR-replay trials** spanning **5 major TypeScript OSS repositories** along the `AGENTS.md` size curve (`1.3 KB → 22.0 KB`, 25 real Dec 2026 merged bug-fix PRs × Claude Code `claude-opus-5-6` & OpenAI Codex + 80 Leave-One-Out section ablation trials across 33 real `##` sections), plus **144 trials** on our 12-task Modern Stack Day-1 breaking-change benchmark (`322/324` completed with zero timeouts). All suites, raw JSON/Markdown reports, and `holes.md` failure digests are committed in [`benchmarks/`](./benchmarks).

### Cross-Repo A/B Summary (25 Real Dec 2026 Bug-Fix PRs, 100 Live Trials)

<p align="center">
  <img src="https://raw.githubusercontent.com/portdeveloper/agent-ablate/main/assets/chart-ab-tokens.png" alt="Real AGENTS.md impact on token usage across 5 OSS repos for Claude Code vs OpenAI Codex" width="900" />
</p>

| Repository | Instruction File | Size (`##` secs) | Claude Pass | Claude Tokens / Wall / Avg Cost | Codex Pass | Codex Tokens / Wall / Avg Cost | Artifacts |
| --- | --- | ---: | :---: | --- | :---: | --- | --- |
| [`modelcontextprotocol/typescript-sdk`](./benchmarks/real-world/mcp-typescript-sdk/agent-ablate.yaml) | `CLAUDE.md` | 1.3 KB (0) | 4/5 → 4/5 | **+12.3%** / +0.4% / +2.4% | 4/5 → 4/5 | **-19.0%** / -7.0% / **-14.4%** | [A/B](./benchmarks/real-world/mcp-typescript-sdk/results/ab-report.md) · [holes](./benchmarks/real-world/mcp-typescript-sdk/results/ab-holes.md) |
| [`sveltejs/svelte`](./benchmarks/real-world/svelte/agent-ablate.yaml) | `AGENTS.md` | 4.4 KB (5) | 5/5 → **4/5 (-20pp)** | -23.4% / +9.7% / -7.1% | 4/5 → 4/5 | **+35.2%** / **+34.2%** / **+19.5%** | [A/B](./benchmarks/real-world/svelte/results/ab-report.md) · [ablate](./benchmarks/real-world/svelte/results/ablate-report.md) · [holes](./benchmarks/real-world/svelte/results/ab-holes.md) |
| [`better-auth/better-auth`](./benchmarks/real-world/better-auth/agent-ablate.yaml) | `AGENTS.md` | 6.5 KB (6) | 5/5 → 5/5 | +4.0% / +10.0% / +4.7% | 5/5 → 5/5 | **+150.5%** / **+116.6%** / **+97.2%** | [A/B](./benchmarks/real-world/better-auth/results/ab-report.md) · [ablate](./benchmarks/real-world/better-auth/results/ablate-report.md) |
| [`vitest-dev/vitest`](./benchmarks/real-world/vitest/agent-ablate.yaml) | `AGENTS.md` | 19.1 KB (14) | 5/5 → 5/5 | **+50.0%** / **+23.4%** / **+32.6%** | 4/5 → 4/5 | **+27.2%** / -4.4% / **+23.0%** | [A/B](./benchmarks/real-world/vitest/results/ab-report.md) · [ablate](./benchmarks/real-world/vitest/results/ablate-report.md) · [holes](./benchmarks/real-world/vitest/results/ab-holes.md) |
| [`colinhacks/zod`](./benchmarks/real-world/zod/agent-ablate.yaml) | `AGENTS.md` | 22.0 KB (8) | 4/5 → 4/5\* | **+10.0%** / **-42.3%** / +4.2% | 3/5 → 3/5 | **-52.8%** / **-45.7%** / **-40.9%** | [A/B](./benchmarks/real-world/zod/results/ab-report.md) · [ablate](./benchmarks/real-world/zod/results/ablate-report.md) · [holes](./benchmarks/real-world/zod/results/ab-holes.md) |
| **Aggregate (25 PRs / agent)** | — | **1.3–22 KB** | **23/25 → 22/25 (-4.0pp)** | **Higher cost & slower on 4/5 repos** | **20/25 → 20/25 (0.0pp)** | **-53% to +151% tokens** | 100 A/B + 80 ablation trials |

*\*99 of 100 real-world A/B trials finished within `480s` with complete native telemetry (uniform `claude-opus-5-6` on all 50 Claude Code runs; `0` timeouts across all 50 Codex runs; 1 `zod` Claude baseline trial hit `480s` while still passing and is excluded from token/cost averages). All `pnpm` monorepos use isolated per-worktree `pnpm install` rather than symlinking `node_modules`.*

### Leave-One-Out Section Ablation Across 33 Real `##` Sections (80 Codex Trials)

Running `agent-ablate ablate` across all 4 multi-section `AGENTS.md` files (`n=2–3` PR-replay tasks × 1 trial per arm) classified **82% of real sections (27 of 33)** as **Dead weight** or **Harmful** on bug-fix tasks—and **0 of 33** dropped pass rate when removed:

<p align="center">
  <img src="https://raw.githubusercontent.com/portdeveloper/agent-ablate/main/assets/chart-ablation-verdicts.png" alt="Leave-One-Out ablation verdicts across 33 real H2 sections in 4 OSS repos" width="900" />
</p>

| Repository (`AGENTS.md`) | Sections | Essential | Helpful | Dead Weight | Harmful | Key Finding |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| `sveltejs/svelte` (4.4 KB) | 5 | 0 | **1** (`Security Policy`) | 2 | **2** (`Tests`, `Quick Reference`) | Dropping `Tests` kept pass rate (`2/3`) while cutting tokens **-51.0%**, wall **-59.3%**, and avg cost **-37.4%**; dropping `Quick Reference` cut tokens **-25.4%** and wall **-37.9%** (`0` timeouts). |
| `better-auth/better-auth` (6.5 KB) | 6 | 0 | 0 | 5 | **1** (`Important Development Notes`) | Dropping `Important Development Notes` (`Ensure pnpm typecheck passes`) kept `2/2` pass while slashing tokens **-63.6%** (`816.7k → 296.9k`), wall **-62.7%** (`144.2s → 53.8s`, **2.7× faster**), and avg cost **-47.0%** (`0` timeouts). |
| `vitest-dev/vitest` (19.1 KB) | 14 | 0 | **1** (`Setup and Development`) | 10 | **3** (`Testing`, `Common Workflows`, `Dependencies and Tools`) | **13 of 14 sections (93%)** were dead weight or harmful: only the 16-line `Setup and Development` commands helped (`+40.2%` tokens when removed), while dropping `Testing` or `Dependencies and Tools` cut tokens **-33%**. |
| `colinhacks/zod` (22.0 KB) | 8 | 0 | **4** (`Development Commands`, `Rules`, `The three axes`, `Triaging...`) | 4 | 0 | `Development Commands` (`+82.2%` tokens / `+66.2%` cost when removed) and `Rules` (`+33.4%` tokens) drove the Codex speedup; all 4 PR-workflow/policy sections were dead weight. |
| **Total** | **33** | **0 (0%)** | **6 (18%)** | **21 (64%)** | **6 (18%)** | **Only 6/33 sections (18%) helped bug-fix tasks—mostly short scoped build/test commands & invariants.** |

**Four practical takeaways for maintainers:**
1. **Zero pass-rate lift on mature repos, huge efficiency variance:** Across 25 real PRs, existing `AGENTS.md` files delivered `0.0pp` pass-rate lift on Codex and `-4.0pp` on Claude Code, while swinging token usage from **-52.8%** (`zod` on Codex) to **+150.5%** (`better-auth` on Codex) and adding **+50.0% tokens / +32.6% USD** on `vitest` (Claude Code).
2. **Size doesn't predict cost—global check mandates do:** Better Auth's 6.5 KB `AGENTS.md` caused a **2.5× token / 2.2× wall-time / 2.0× cost** regression on Codex because `## Important Development Notes` mandated a 52-package `pnpm typecheck` before finishing; removing that single section sped Codex up **2.7×** and cut tokens **-63.6%**.
3. **Same file, opposite effect across agents:** Both `zod` (`-52.8%` Codex vs. `+10.0%` Claude tokens) and `mcp-typescript-sdk` (`-19.0%` Codex vs. `+12.3%` Claude tokens) helped Codex while increasing token/USD spend on Claude Code. Never ship an `AGENTS.md` after testing only one agent.
4. **Move workflow/policy prose into lazy `SKILL.md` files:** Short, scoped command cheatsheets (`Development Commands`, `Setup and Development`) and non-obvious repo invariants earn their always-on context tokens. PR templates, issue triage, security policies, and heavy test-authoring guides may still be useful for non-bug-fix workflows—which is why they belong in on-demand `SKILL.md` files rather than taxing every turn in `AGENTS.md`.

<details>
<summary><strong>Methodology, Isolation &amp; Limitations</strong></summary>

- **Task selection:** For each repository, we selected 5 recent December 2026 merged bug-fix PRs and checked out their pre-PR parent commits (`ref: <sha>^`). Each verifier injects the PR's actual regression test via `git show` / `git archive` and runs the repo's real test suite (restoring via `trap`). Every task was verified deterministically to fail on `<sha>^` and pass on `<sha>` before running agents.
- **Hermetic isolation:** Every `(arm, task, trial)` runs in a detached `git worktree` (including when `repo:` points to a subdirectory of a larger git repo, stripping ancestor instruction files up to the worktree root). Pre-existing root and nested `AGENTS.md`, `CLAUDE.md` (including dangling `CLAUDE.md -> AGENTS.md` symlinks), `.claude/{rules,commands,agents,settings.json,skills}`, `.agents/skills`, and `.codex/skills` are stripped before injecting the arm variant. Claude Code runs with `--setting-sources project --strict-mcp-config --no-session-persistence`; Codex runs with `--ephemeral --ignore-user-config --ignore-rules --sandbox workspace-write` plus isolated temp `HOME`/`CODEX_HOME` (symlinking only `auth.json`) so host `~/.agents/skills/*` cannot leak.
- **pnpm workspace safety:** All pnpm monorepos run per-worktree `pnpm install --offline --prefer-offline --ignore-scripts` (or `--prefer-offline` when lockfiles shift across historical commits) rather than symlinking subpackage `node_modules`.
- **Timeout-safe telemetry:** Incomplete timed-out trials (`timedOut && (exitCode !== 0 || totalTokens === 0)`) are excluded from per-trial token and `Avg Cost` averages, and `classifyAblationVerdict` refuses to classify an arm as `HARMFUL` if either `full` or the ablated arm timed out.
- **Limitations:** Real-world suites ran `trials=1` per task (`n=5` tasks for A/B, `n=2–3` tasks for LOO ablations) so single-section results contain run-to-run variance (for example, `svelte`'s `Security Policy` token swing). In addition, PR-replay prompts often reference the affected file or module, which narrows how much pure codebase-navigation prose can help compared to open-ended feature discovery. Multi-trial median/IQR reporting is on the `v0.3` roadmap.

</details>

### Modern Stack Day-1 Benchmark (Zod v4, Tailwind CSS v4, Drizzle ORM, Next.js 16)

12 deterministic breaking-change tasks with hidden external verifiers ([suite](./benchmarks/modern-stack/agent-ablate.yaml), [72-trial A/B report](./benchmarks/modern-stack/results/ab-report.md), [72-trial ablation report](./benchmarks/modern-stack/results/ablate-report.md)):

- **100% skill trigger accuracy** across both Claude Code (`12/12`) and Codex (`12/12`) with zero host skill leakage (`0` unexpected triggers on `baseline` and `agents-md`).
- Unlike mature repos where agents already know the codebase, **Day-1 breaking APIs** *do* get pass-rate lift: on Codex, `baseline` missed a Zod v4 strict-record pattern (`11/12`), while both `AGENTS.md` and `skills` hit `12/12` (**+8.3pp**) at lower cost—and lazy `skills` used **-16.9% fewer tokens than baseline** (`-10.1%` vs. always-on `AGENTS.md`) at `$0.0338` avg cost (`$0.1435` on Claude, cheapest of all 3 arms).
- Under 72-trial Leave-One-Out ablation on Codex, dropping `## Drizzle ORM` dropped pass rate from `12/12 → 11/12` (**ESSENTIAL, -8.3pp**), confirming that targeted Day-1 API rules earn their place once host skill leakage is eliminated.

---

## Requirements

- Node.js `>= 22`
- `git`
- At least one supported agent CLI installed and authenticated:
  - Claude Code (`claude`)
  - OpenAI Codex (`codex`)

## Quick Start

```bash
# 0. Auto-generate a PR-replay agent-ablate.yaml from your repo's recent bug-fix commits
npx agent-ablate init --from-commits 5

# 1. Baseline vs. AGENTS.md or SKILL.md across Claude Code & Codex
npx agent-ablate run agent-ablate.yaml --agent claude,codex --agents-md ./AGENTS.md
npx agent-ablate run agent-ablate.yaml --agent claude,codex --skill ./skills/zod-v4

# 2. Compare AGENTS.md vs. SKILL.md (or Claude vs. Codex / models)
npx agent-ablate compare agent-ablate.yaml --a agents-md:./AGENTS.md --b skill:./skills/zod-v4
npx agent-ablate compare agent-ablate.yaml baseline agents-md skills

# 3. Leave-One-Out ablation (tags Essential, Helpful, Dead weight, or Harmful)
npx agent-ablate ablate agent-ablate.yaml --target ./AGENTS.md --agent codex
npx agent-ablate ablate agent-ablate.yaml --target ./skills --agent claude
```

## Suite Configuration (`agent-ablate.yaml` or `.json`)

```yaml
name: modern-stack
repo: ./fixture
ref: HEAD                      # default git ref (can be overridden per task!)
symlinkPaths: [node_modules]   # fast untracked deps for single-package / Bun repos
# setup: "pnpm install --offline --prefer-offline --ignore-scripts" # recommended for pnpm workspace monorepos
trials: 1
concurrency: 2
timeoutSec: 300

variants:
  baseline: {}
  agents-md:
    agentsMd: ./AGENTS.md
  skills:
    skills: [./skills/zod-v4, ./skills/tailwind-v4]

tasks:
  - id: zod-v4-formats-errors
    ref: HEAD                  # optional per-task commit SHA (great for replaying real PRs)
    prompt: |
      Update src/zod/user.ts to use Zod v4 top-level formats and unified error option.
    verify: 'npx tsc --noEmit && node --test "$AGENT_ABLATE_SUITE_DIR/verifiers/zod-v4-formats-errors.test.ts"'
    expectedSkills: [zod-v4]
```

> **Note on pnpm workspace monorepos:** Avoid symlinking subpackage `node_modules` via `symlinkPaths` when packages use `workspace:*` references (pnpm's relative symlinks resolve back into the source repo instead of the detached worktree). Use `setup: "pnpm install --offline --prefer-offline --ignore-scripts"` so each worktree gets fast, isolated local workspace links.

## Hermetic Isolation & Cross-Agent Mapping

Every `(arm, task, trial)` runs in a detached `git worktree` with POSIX process-group cleanup on timeout, exit, `SIGINT`, and `SIGTERM`:

- **Repo & ancestor stripping:** Root and nested `AGENTS.md`, `CLAUDE.md` (including symlinks), `.claude/{rules,commands,agents,settings.json,skills}`, `.agents/skills`, and `.codex/skills` in the worktree (and any ancestor dirs when `repo:` is a subdirectory) are removed before injecting a variant so `baseline` is truly zero-instruction.
- **Global config & user-skill isolation:**
  - Claude Code runs with `--setting-sources project --strict-mcp-config --no-session-persistence --permission-mode acceptEdits --permission-prompts none --allowedTools "Edit,Write,Read,Bash,Glob,Grep,Skill"`.
  - Codex runs with `--ephemeral --ignore-user-config --ignore-rules --sandbox workspace-write` inside an isolated temp `HOME` / `CODEX_HOME` (symlinking only `auth.json`) so host `~/.agents/skills/*` cannot leak into runs.
  - Opt out with `--allow-user-config`.
- **Native path mapping:** `AGENTS.md` maps to `CLAUDE.md` on Claude Code and `AGENTS.md` on Codex; skills map to `.claude/skills/<name>/` and `.agents/skills/<name>/` respectively. Pass `--raw-paths` to test literal paths without remapping.
- **Hidden external verifiers:** `AGENT_ABLATE_SUITE_DIR` is passed only to deterministic `verify` commands (never to the agent), so grading tests can live outside the target git repo without agent peeking.

## Artifacts Written Per Run

Every run writes to `.agent-ablate/runs/<run-id>/` (or `--out <dir>`):

- `report.md` — publish-ready Markdown tables (with per-trial `Avg Cost` & timeout indicators) + per-task pass/trigger matrix + ablation summary
- `report.json` — structured telemetry (pass rate, skill trigger %, `telemetryCount`, tokens, cache hit %, turns, wall time, USD cost)
- `holes.md` — deterministic failure digest (prompts, trigger misses, verifier stderr tails, agent-only diff excerpts)
- `failures/<arm>/<task>-trial-<n>/{git.diff,verify.log,events.jsonl}` — exact agent patch (excluding injected instruction files), verifier output, and raw agent event stream

## Development & Tests

```bash
npm run build
npm test
```
