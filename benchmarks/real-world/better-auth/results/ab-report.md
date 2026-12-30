# agent-ablate run report — `real-better-auth`

- **Run ID:** `20261230-212206-run-18u2`
- **Timestamp:** 2026-12-30T18:37:39.819Z
- **Suite:** `benchmarks/real-world/better-auth/agent-ablate.yaml`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Avg Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline (claude) | claude (`claude-opus-5-6`) | 5/5 (100.0%) | control | — | 359.3k | 87.8% | 12.0 | 143.1s | $0.5201 |
| agents-md (claude) | claude (`claude-opus-5-6`) | 5/5 (100.0%) | 0.0pp | — | 373.7k | 87.8% | 13.6 | 157.4s | $0.5448 |
| baseline (codex) | codex | 5/5 (100.0%) | control | — | 323.7k | 94.7% | 1.0 | 78.6s | $0.0798 |
| agents-md (codex) | codex | 5/5 (100.0%) | 0.0pp | — | 811.1k | 97.3% | 1.0 | 170.2s | $0.1574 |

## Per-Task Results

| Task | baseline (claude) | agents-md (claude) | baseline (codex) | agents-md (codex) |
| --- | --- | --- | --- | --- |
| `ba-core-normalize-scopes` | PASS | PASS | PASS | PASS |
| `ba-memory-adapter-select-order` | PASS | PASS | PASS | PASS |
| `ba-email-otp-already-verified` | PASS | PASS | PASS | PASS |
| `ba-rate-limit-exempt-ip-warn` | PASS | PASS | PASS | PASS |
| `ba-db-hooks-null-context` | PASS | PASS | PASS | PASS |
