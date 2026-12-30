# AGENTS.md

Minimal, high-signal project guide for `agent-ablate` (keep sections short and ablatable).

## Development Commands

- `npm run build` — compile `src/` → `dist/` (ESM, Node 22+, single runtime dependency `yaml`) and `chmod +x dist/cli.js`
- `npm test` — compile `tsconfig.test.json` → `dist-test/` and run all `node:test` unit + mocked CLI integration tests
- `npm run typecheck` — typecheck `src/` without emitting
- `npm pack --dry-run --cache /tmp/npm-cache` — inspect npm tarball contents (must only include `dist/`, `README.md`, `LICENSE`, `package.json`)

## Architecture Invariants

- **Hermetic worktrees (`src/worktree.ts`, `src/inject.ts`):** Every `(arm, task, trial)` runs in a detached `git worktree` with cleanup on exit/`SIGINT`/`SIGTERM`. Strip existing `AGENTS.md`, `CLAUDE.md`, `.claude/skills`, and `.agents/skills` before injecting variant files, and exclude injected/stripped/symlinked paths when capturing agent-only `git.diff`.
- **Cross-agent path mapping:** Unless `--raw-paths` is passed, map `AGENTS.md` → `CLAUDE.md` and skills → `.claude/skills/<name>/` for Claude Code, and `AGENTS.md` + `.agents/skills/<name>/` for Codex.
- **Claude Code headless permissions (`src/adapters/claude.ts`):** Default to `--permission-mode acceptEdits --permission-prompts none --allowedTools "Edit,Write,Read,Bash,Glob,Grep,Skill"` (plus `--setting-sources project --strict-mcp-config --no-session-persistence`). Managed Claude Code builds silently downgrade `--dangerously-skip-permissions` to `default` mode and deny `Write`.
- **Codex headless isolation (`src/adapters/codex.ts`):** Default to `codex exec --json --ephemeral --sandbox workspace-write --ignore-user-config --ignore-rules -C <worktree>`. Remember OpenAI `input_tokens` includes `cached_input_tokens`, so subtract cached tokens when computing uncached input.
- **Hidden external verifiers (`src/verifier.ts`, `src/runner.ts`):** Pass `AGENT_ABLATE_SUITE_DIR` only to deterministic verifier commands (never to agent processes) so grading tests can live outside the target git repo.
- **Ablation verdicts & timeout safety (`src/ablate.ts`, `src/runner.ts`):**
  - Exclude timed-out trials with `0` reported tokens from token/cost averages, and never classify a timed-out arm as `harmful` for "saving tokens."
  - Classify equal-pass-rate sections that cause ≥20% token/cost regression or ≥20% (and ≥2s) wall-time regression when removed as `helpful` rather than `dead-weight`.
- **pnpm workspace monorepos:** Never symlink subpackage `node_modules` via `symlinkPaths` when packages use `workspace:*` references (pnpm's relative links resolve back to the source repo). Use `setup: "pnpm install --offline --prefer-offline --ignore-scripts"` per worktree instead.
- **Mocked CLI testing (`test/fixtures/`):** Use `AGENT_ABLATE_CLAUDE_BIN` and `AGENT_ABLATE_CODEX_BIN` env overrides to test runner, parsers, isolation, and ablation deterministically without live API calls.

## Roadmap (v0.2)

- `agent-ablate init --from-commits <n>`: auto-generate a PR-replay `agent-ablate.yaml` from recent bug-fix commits (`ref: <sha>^` + test file).
- Multi-trial statistics (`pass@1`, consistency %, median/IQR tokens and wall time for `--trials >= 3`).
- Zero-backend static `report.html` (`--html`) generated from `report.json` with ablation table and expandable `git.diff`/`verify.log` drawers.
- Additional agent adapters (Gemini CLI / OpenCode) and automatic `pnpm-workspace.yaml` `symlinkPaths` warning.
