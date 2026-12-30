# agent-ablate ablate report — `real-better-auth`

- **Run ID:** `20261230-213841-ablate-uldr`
- **Timestamp:** 2026-12-30T18:56:44.353Z
- **Suite:** `benchmarks/real-world/better-auth/agent-ablate.yaml`
- **Ablation target:** `repo/AGENTS.md`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Avg Cost | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| full (AGENTS.md) | codex | 2/2 (100.0%) | control | — | 816.7k | 95.9% | 1.0 | 144.2s | $0.1738 | **control** |
| without "Project Structure" | codex | 2/2 (100.0%) | 0.0pp | — | 778.3k | 95.5% | 1.0 | 131.4s | $0.1698 | **DEAD WEIGHT** |
| without "Commands" | codex | 2/2 (100.0%) | 0.0pp | — | 877.1k | 95.9% | 1.0 | 145.6s | $0.1837 | **DEAD WEIGHT** |
| without "Writing Code" | codex | 2/2 (100.0%) | 0.0pp | — | 860.8k | 96.1% | 1.0 | 142.6s | $0.1779 | **DEAD WEIGHT** |
| without "Issue Triage and Architecture" | codex | 2/2 (100.0%) | 0.0pp | — | 814.0k | 95.8% | 1.0 | 143.5s | $0.1739 | **DEAD WEIGHT** |
| without "Testing" | codex | 2/2 (100.0%) | 0.0pp | — | 786.7k | 95.6% | 1.0 | 131.8s | $0.1690 | **DEAD WEIGHT** |
| without "Important Development Notes" | codex | 2/2 (100.0%) | 0.0pp | — | 296.9k | 91.0% | 1.0 | 53.8s | $0.0921 | **HARMFUL** |

## Per-Task Results

| Task | full (AGENTS.md) | without "Project Structure" | without "Commands" | without "Writing Code" | without "Issue Triage and Architecture" | without "Testing" | without "Important Development Notes" |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `ba-memory-adapter-select-order` | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `ba-email-otp-already-verified` | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

## Ablation Summary

- **Essential (0):** none
- **Helpful / Efficiency (0):** none
- **Dead weight (5):** `Project Structure`, `Commands`, `Writing Code`, `Issue Triage and Architecture`, `Testing`
- **Harmful (1):** `Important Development Notes`
