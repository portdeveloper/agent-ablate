# agent-ablate run report — `real-better-auth`

- **Run ID:** `20261230-155808-run-n3km`
- **Timestamp:** 2026-12-30T13:35:57.291Z
- **Suite:** `/tmp/agent-ablate-runs/better-auth-suite.yaml`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Total Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline (claude) | claude | 5/5 (100.0%) | control | — | 293.9k | 86.1% | 8.8 | 152.3s | $2.73 |
| agents-md (claude) | claude | 5/5 (100.0%) | 0.0pp | — | 249.2k | 84.0% | 6.6 | 239.2s | $4.07 |
| baseline (codex) | codex | 5/5 (100.0%) | control | — | 323.7k | 94.7% | 1.0 | 78.6s | $0.3992 |
| agents-md (codex) | codex | 5/5 (100.0%) | 0.0pp | — | 811.1k | 97.3% | 1.0 | 170.2s | $0.7872 |

## Per-Task Results

| Task | baseline (claude) | agents-md (claude) | baseline (codex) | agents-md (codex) |
| --- | --- | --- | --- | --- |
| `ba-core-normalize-scopes` | PASS | PASS | PASS | PASS |
| `ba-memory-adapter-select-order` | PASS | PASS | PASS | PASS |
| `ba-email-otp-already-verified` | PASS | PASS | PASS | PASS |
| `ba-rate-limit-exempt-ip-warn` | PASS | PASS | PASS | PASS |
| `ba-db-hooks-null-context` | PASS | PASS | PASS | PASS |
