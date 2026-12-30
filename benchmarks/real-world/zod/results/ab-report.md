# agent-ablate run report — `real-colinhacks-zod`

- **Run ID:** `20261230-133203-run-tjaq`
- **Timestamp:** 2026-12-30T10:51:56.291Z
- **Suite:** `/tmp/skilldiff-real-evals/zod-suite.yaml`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Total Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline (claude) | claude | 4/5 (80.0%) | control | — | 428.2k | 85.6% | 7.4 | 241.2s | $8.55 |
| agents-md (claude) | claude | 4/5 (80.0%) | 0.0pp | — | 546.5k | 88.2% | 10.0 | 237.0s | $8.48 |
| baseline (codex) | codex | 3/5 (60.0%) | control | — | 728.3k | 96.4% | 1.0 | 104.7s | $0.7489 |
| agents-md (codex) | codex | 3/5 (60.0%) | 0.0pp | — | 344.1k | 93.7% | 1.0 | 56.9s | $0.4424 |

## Per-Task Results

| Task | baseline (claude) | agents-md (claude) | baseline (codex) | agents-md (codex) |
| --- | --- | --- | --- | --- |
| `zod-url-backslash` | PASS | PASS | FAIL | FAIL |
| `zod-catch-clone` | PASS | PASS | PASS | PASS |
| `zod-template-backslash` | PASS | PASS | PASS | PASS |
| `zod-intersection-stopped` | FAIL | FAIL | FAIL | FAIL |
| `zod-memoizer-throw` | PASS | PASS | PASS | PASS |
