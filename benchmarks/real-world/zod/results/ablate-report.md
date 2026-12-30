# agent-ablate ablate report — `real-colinhacks-zod`

- **Run ID:** `20261230-135856-ablate-bdjt`
- **Timestamp:** 2026-12-30T11:13:08.495Z
- **Suite:** `/tmp/skilldiff-real-evals/zod-suite.yaml`
- **Ablation target:** `/tmp/skilldiff-real-repos/zod/AGENTS.md`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Total Cost | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| full (AGENTS.md) | codex | 2/2 (100.0%) | control | — | 397.8k | 94.7% | 1.0 | 57.9s | $0.1856 | **control** |
| without "Development Commands" | codex | 2/2 (100.0%) | 0.0pp | — | 724.7k | 95.9% | 1.0 | 120.9s | $0.3084 | **HELPFUL** |
| without "Rules" | codex | 2/2 (100.0%) | 0.0pp | — | 530.6k | 95.9% | 1.0 | 84.1s | $0.2373 | **HELPFUL** |
| without "The three axes" | codex | 2/2 (100.0%) | 0.0pp | — | 481.2k | 95.5% | 1.0 | 78.2s | $0.2157 | **HELPFUL** |
| without "Format validators: spec compliance is not the bar" | codex | 2/2 (100.0%) | 0.0pp | — | 367.1k | 94.3% | 1.0 | 60.7s | $0.1845 | **DEAD WEIGHT** |
| without "Triaging issues and PRs" | codex | 2/2 (100.0%) | 0.0pp | — | 537.8k | 95.8% | 1.0 | 74.5s | $0.2410 | **HELPFUL** |
| without "Iterating on a contributor PR in a worktree" | codex | 2/2 (100.0%) | 0.0pp | — | 349.0k | 94.1% | 1.0 | 62.6s | $0.1752 | **DEAD WEIGHT** |
| without "Commenting on issues and PRs" | codex | 2/2 (100.0%) | 0.0pp | — | 392.3k | 94.8% | 1.0 | 120.9s | $0.0935 | **DEAD WEIGHT** |
| without "Pushing to a new branch (don't accidentally push to main)" | codex | 2/2 (100.0%) | 0.0pp | — | 391.4k | 94.3% | 1.0 | 66.2s | $0.1928 | **DEAD WEIGHT** |

## Per-Task Results

| Task | full (AGENTS.md) | without "Development Commands" | without "Rules" | without "The three axes" | without "Format validators: spec compliance is not the bar" | without "Triaging issues and PRs" | without "Iterating on a contributor PR in a worktree" | without "Commenting on issues and PRs" | without "Pushing to a new branch (don't accidentally push to main)" |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `zod-catch-clone` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `zod-template-backslash` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

## Ablation Summary

- **Essential (0):** none
- **Helpful / Efficiency (4):** `Development Commands`, `Rules`, `The three axes`, `Triaging issues and PRs`
- **Dead weight (4):** `Format validators: spec compliance is not the bar`, `Iterating on a contributor PR in a worktree`, `Commenting on issues and PRs`, `Pushing to a new branch (don't accidentally push to main)`
- **Harmful (0):** none
