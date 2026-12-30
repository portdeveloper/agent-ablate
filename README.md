# agent-ablate

Deterministic, cross-agent A/B and ablation eval CLI for `AGENTS.md` and `SKILL.md` files.

Automates the **"holes & mold"** workflow:
1. Run a clean, hermetic zero-instruction **baseline** in isolated `git worktree`s.
2. Harvest real compiler/test failures and agent diffs into `holes.md` + `failures/`.
3. Author a minimal `AGENTS.md` or `SKILL.md` ("mold") targeting those exact failures.
4. Measure lift (`run` / `compare`) across **Claude Code** and **Codex**, then run **`ablate`** to drop one `##` section or skill at a time and classify each unit as **Essential**, **Helpful**, **Dead weight**, or **Harmful**.

---

## Real-World Proof

Before shipping `v0.1`, we ran `agent-ablate` live across **154 isolated `git worktree` trials** on two real OSS repositories (replaying actual Dec 2026 merged bug-fix PRs from their pre-PR parent commits) plus our 12-task Modern Stack benchmark. All raw JSON, Markdown reports, and `holes.md` failure digests are committed in [`benchmarks/`](./benchmarks).

### 1. `colinhacks/zod` — Real 22KB, 8-Section `AGENTS.md`

Replaying 5 real Dec 2026 bug-fix PRs (`#6848`, `#6849`, `#6809`, `#6790`, `#6765`) verified with Zod's own `check:comments` script + Vitest suite ([suite](./benchmarks/real-world/zod/agent-ablate.yaml), [A/B report](./benchmarks/real-world/zod/results/ab-report.md), [holes digest](./benchmarks/real-world/zod/results/ab-holes.md)):

| Arm | Agent | Pass Rate | Delta | Avg Tokens (Cache %) | Avg Turns | Avg Wall | Total Cost |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `baseline` | Claude Code | 4/5 (80.0%) | base | 428.2k (85.6%) | 7.4 | 241.2s | $8.55 |
| `AGENTS.md` | Claude Code | 4/5 (80.0%) | 0.0pp | **546.5k (+27.6%)** | **10.0** | 237.0s | $8.48 |
| `baseline` | Codex | 3/5 (60.0%) | base | 728.3k (96.4%) | 1.0 | 104.7s | $0.7489 |
| `AGENTS.md` | Codex | 3/5 (60.0%) | 0.0pp | **344.1k (-52.8%)** | 1.0 | **56.9s (-45.7%)** | **$0.4424 (-41%)** |

**Same 22KB `AGENTS.md`, opposite efficiency effect across agents:** on Codex it cut tokens by **-52.8%** and wall time by **-45.7%**, while on Claude Code it *increased* tokens by **+27.6%** and turns (`7.4 → 10.0`) with zero pass-rate gain.

Running `agent-ablate ablate` on Zod's real `AGENTS.md` (18 live Codex trials, [full ablation report](./benchmarks/real-world/zod/results/ablate-report.md)) pinpointed *why*:

| Removed `##` Section | Pass Rate | Avg Tokens | Avg Wall | Cost | Verdict |
| --- | ---: | ---: | ---: | ---: | --- |
| `full (AGENTS.md)` | 2/2 (100%) | 397.8k | 57.9s | $0.1856 | **control** |
| `without "Development Commands"` | 2/2 (100%) | **724.7k (+82%)** | **120.9s (2.1×)** | **$0.3084 (+66%)** | **HELPFUL** |
| `without "Rules"` | 2/2 (100%) | **530.6k (+33%)** | **84.1s (+45%)** | **$0.2373 (+28%)** | **HELPFUL** |
| `without "The three axes"` | 2/2 (100%) | 481.2k (+21%) | 78.2s (+35%) | $0.2157 | **HELPFUL** |
| `without "Format validators..."` | 2/2 (100%) | 367.1k (-8%) | 60.7s | $0.1845 | **DEAD WEIGHT** |
| `without "Iterating on a contributor PR..."` | 2/2 (100%) | 349.0k (-12%) | 62.6s | $0.1752 | **DEAD WEIGHT** |
| `without "Commenting on issues and PRs"` | 2/2 (100%) | 392.3k (-1%) | 120.9s* | $0.0935* | **DEAD WEIGHT** |
| `without "Pushing to a new branch..."` | 2/2 (100%) | 391.4k (-2%) | 66.2s | $0.1928 | **DEAD WEIGHT** |

*Takeaway for maintainers:* `## Development Commands` and `## Rules` drive almost all the win. The four PR-workflow / policy sections are dead weight during coding tasks and belong in lazy `SKILL.md` files rather than always-on `AGENTS.md`. (*1 of 2 trials in `without "Commenting on issues and PRs"` timed out at 180s; timeout-safe averaging excludes incomplete 0-token telemetry.)

### 2. `modelcontextprotocol/typescript-sdk` — Minimal 14-Line `CLAUDE.md`

Replaying 5 real Dec 2026 PRs (`#3383`, `#3384`, `#3368`, `#3367`, `#3352`) ([suite](./benchmarks/real-world/mcp-typescript-sdk/agent-ablate.yaml), [A/B report](./benchmarks/real-world/mcp-typescript-sdk/results/ab-report.md), [holes digest](./benchmarks/real-world/mcp-typescript-sdk/results/ab-holes.md)):

| Arm | Agent | Pass Rate | Delta | Avg Tokens (Cache %) | Avg Wall | Total Cost |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `baseline` | Claude Code | 2/5 (40.0%) | base | 396.4k (87.4%) | 152.9s | $5.38 |
| `CLAUDE.md` | Claude Code | 2/5 (40.0%) | 0.0pp | 443.2k (88.1%) | 160.7s | **$4.35 (-19%)** |
| `baseline` | Codex | 2/5 (40.0%) | base | 241.2k (94.0%) | 58.4s | $0.3032 |
| `CLAUDE.md` | Codex | 2/5 (40.0%) | 0.0pp | **187.0k (-22.5%)** | **50.2s (-14%)** | **$0.2662 (-12%)** |

### 3. Modern Stack Day-1 Benchmark (Zod v4, Tailwind CSS v4, Drizzle ORM, Next.js 16)

12 deterministic breaking-change tasks with hidden external verifiers ([suite](./benchmarks/modern-stack/agent-ablate.yaml), [72-trial A/B report](./benchmarks/modern-stack/results/ab-report.md), [24-trial ablation report](./benchmarks/modern-stack/results/ablate-report.md)):

- **100% skill trigger accuracy** across both Claude Code (12/12) and Codex (12/12).
- On Codex, `baseline` missed Zod v4's `.overwrite()` (`10/12`), while both `AGENTS.md` and `skills` fixed it (**+8.3pp**) at lower token/USD cost; `agent-ablate ablate` immediately tagged `## Zod v4` as **ESSENTIAL (-25.0pp)** and flagged `## General Code Style` as **DEAD WEIGHT** (cutting it saved **14.7%** tokens at 100% pass rate).

---

## Requirements

- Node.js `>= 22`
- `git`
- At least one supported agent CLI installed and authenticated:
  - Claude Code (`claude`)
  - OpenAI Codex (`codex`)

## Quick Start

```bash
npm install
npm run build

# 1. Baseline vs. AGENTS.md or SKILL.md
npx agent-ablate run agent-ablate.yaml --agent claude --agents-md ./AGENTS.md
npx agent-ablate run agent-ablate.yaml --agent claude,codex --skill ./skills/zod-v4

# 2. Compare AGENTS.md vs. SKILL.md (or Claude vs. Codex / models)
npx agent-ablate compare agent-ablate.yaml --a agents-md:./AGENTS.md --b skill:./skills/zod-v4
npx agent-ablate compare agent-ablate.yaml baseline agents-md skills

# 3. Leave-One-Out ablation (flags Essential, Helpful, Dead weight, or Harmful)
npx agent-ablate ablate agent-ablate.yaml --target ./AGENTS.md --agent claude
npx agent-ablate ablate agent-ablate.yaml --target ./skills --agent codex
```

## Suite Configuration (`agent-ablate.yaml` or `.json`)

```yaml
name: modern-stack
repo: ./fixture
ref: HEAD                      # default git ref (can be overridden per task!)
symlinkPaths: [node_modules]   # fast untracked deps for single-package / Bun repos
# setup: "pnpm install --offline --prefer-offline" # recommended for pnpm workspace monorepos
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

Every `(arm, task, trial)` runs in a detached `git worktree` with automatic cleanup on exit, `SIGINT`, and `SIGTERM`:

- **Repo stripping:** Existing `AGENTS.md`, `CLAUDE.md`, `.claude/skills`, and `.agents/skills` in the worktree are removed before injecting a variant so `baseline` is truly zero-instruction.
- **Global config isolation:**
  - Claude Code runs with `--setting-sources project --strict-mcp-config --no-session-persistence --permission-mode acceptEdits --permission-prompts none --allowedTools "Edit,Write,Read,Bash,Glob,Grep,Skill"`.
  - Codex runs with `--ephemeral --ignore-user-config --ignore-rules --sandbox workspace-write`.
  - Opt out with `--allow-user-config`.
- **Native path mapping:** `AGENTS.md` maps to `CLAUDE.md` on Claude Code and `AGENTS.md` on Codex; skills map to `.claude/skills/<name>/` and `.agents/skills/<name>/` respectively. Pass `--raw-paths` to test literal paths without remapping.
- **Hidden external verifiers:** `AGENT_ABLATE_SUITE_DIR` is passed only to deterministic `verify` commands (never to the agent), so grading tests can live outside the target git repo without agent peeking.

## Artifacts Written Per Run

Every run writes to `.agent-ablate/runs/<run-id>/` (or `--out <dir>`):

- `report.md` — publish-ready Markdown tables + per-task pass/trigger matrix + ablation summary
- `report.json` — structured telemetry (pass rate, skill trigger %, tokens, cache hit %, turns, wall time, USD cost)
- `holes.md` — deterministic failure digest (prompts, trigger misses, verifier stderr tails, agent-only diff excerpts)
- `failures/<arm>/<task>-trial-<n>/{git.diff,verify.log,events.jsonl}` — exact agent patch (excluding injected instruction files), verifier output, and raw agent event stream

## Development & Tests

```bash
npm run build
npm test
```
