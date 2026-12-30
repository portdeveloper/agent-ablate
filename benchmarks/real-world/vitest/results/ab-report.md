# agent-ablate run report — `real-vitest-dev-vitest`

- **Run ID:** `20261230-155704-run-vb24`
- **Timestamp:** 2026-12-30T13:30:53.485Z
- **Suite:** `/tmp/agent-ablate-runs/vitest-suite.yaml`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Total Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline (claude) | claude | 5/5 (100.0%) | control | — | 569.6k | 87.8% | 13.4 | 171.6s | $5.13 |
| agents-md (claude) | claude | 5/5 (100.0%) | 0.0pp | — | 558.3k | 88.3% | 11.6 | 213.9s | $5.21 |
| baseline (codex) | codex | 4/5 (80.0%) | control | — | 593.9k | 96.2% | 1.0 | 103.9s | $0.6312 |
| agents-md (codex) | codex | 4/5 (80.0%) | 0.0pp | — | 755.2k | 95.9% | 1.0 | 99.3s | $0.7762 |

## Per-Task Results

| Task | baseline (claude) | agents-md (claude) | baseline (codex) | agents-md (codex) |
| --- | --- | --- | --- | --- |
| `vitest-mocker-evict-url-id` | PASS | PASS | PASS | PASS |
| `vitest-random-float-max-value` | PASS | PASS | PASS | PASS |
| `vitest-runner-retention` | PASS | PASS | PASS | PASS |
| `vitest-virtual-module-cache` | PASS | PASS | PASS | PASS |
| `vitest-preparse-skipif-runif` | PASS | PASS | FAIL | FAIL |
