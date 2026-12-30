# agent-ablate run report — `real-colinhacks-zod`

- **Run ID:** `20261230-210447-run-byl2`
- **Timestamp:** 2026-12-30T18:31:37.780Z
- **Suite:** `benchmarks/real-world/zod/agent-ablate.yaml`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Avg Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline (claude) | claude (`claude-opus-5-6`) | 4/5 (80.0%) [1 TO] | control | — | 614.3k | 88.4% | 15.8 | 370.7s | $0.8970 |
| agents-md (claude) | claude (`claude-opus-5-6`) | 4/5 (80.0%) | 0.0pp | — | 675.4k | 89.3% | 13.8 | 213.9s | $0.9343 |
| baseline (codex) | codex | 3/5 (60.0%) | control | — | 728.3k | 96.4% | 1.0 | 104.7s | $0.1498 |
| agents-md (codex) | codex | 3/5 (60.0%) | 0.0pp | — | 344.1k | 93.7% | 1.0 | 56.9s | $0.0885 |

## Per-Task Results

| Task | baseline (claude) | agents-md (claude) | baseline (codex) | agents-md (codex) |
| --- | --- | --- | --- | --- |
| `zod-url-backslash` | PASS | PASS | FAIL | FAIL |
| `zod-catch-clone` | PASS | PASS | PASS | PASS |
| `zod-template-backslash` | PASS | PASS | PASS | PASS |
| `zod-intersection-stopped` | FAIL | FAIL | FAIL | FAIL |
| `zod-memoizer-throw` | PASS | PASS | PASS | PASS |
