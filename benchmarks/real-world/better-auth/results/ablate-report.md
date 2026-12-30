# agent-ablate ablate report — `real-better-auth`

- **Run ID:** `20261230-160720-ablate-guv3`
- **Timestamp:** 2026-12-30T13:35:57.589Z
- **Suite:** `/tmp/agent-ablate-runs/better-auth-suite.yaml`
- **Ablation target:** `/tmp/agent-ablate-repos/better-auth/AGENTS.md`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Total Cost | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| full (AGENTS.md) | codex | 2/2 (100.0%) | control | — | 914.8k | 97.4% | 1.0 | 238.0s | $0.3481 | **control** |
| without "Project Structure" | codex | 2/2 (100.0%) | 0.0pp | — | 1.07M | 97.7% | 1.0 | 239.5s | $0.4071 | **DEAD WEIGHT** |
| without "Commands" | codex | 2/2 (100.0%) | 0.0pp | — | 776.0k | 96.4% | 1.0 | 204.4s | $0.1658 | **DEAD WEIGHT** |
| without "Writing Code" | codex | 2/2 (100.0%) | 0.0pp | — | 980.4k | 97.6% | 1.0 | 198.3s | $0.3707 | **DEAD WEIGHT** |
| without "Issue Triage and Architecture" | codex | 2/2 (100.0%) | 0.0pp | — | 677.5k | 97.0% | 1.0 | 205.1s | $0.1443 | **DEAD WEIGHT** |
| without "Testing" | codex | 2/2 (100.0%) | 0.0pp | — | 759.3k | 96.7% | 1.0 | 149.6s | $0.3122 | **DEAD WEIGHT** |
| without "Important Development Notes" | codex | 2/2 (100.0%) | 0.0pp | — | 366.3k | 94.9% | 1.0 | 69.5s | $0.1840 | **DEAD WEIGHT** |

## Per-Task Results

| Task | full (AGENTS.md) | without "Project Structure" | without "Commands" | without "Writing Code" | without "Issue Triage and Architecture" | without "Testing" | without "Important Development Notes" |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ba-memory-adapter-select-order` | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `ba-email-otp-already-verified` | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

## Ablation Summary

- **Essential (0):** none
- **Helpful / Efficiency (0):** none
- **Dead weight (6):** `Project Structure`, `Commands`, `Writing Code`, `Issue Triage and Architecture`, `Testing`, `Important Development Notes`
- **Harmful (0):** none
