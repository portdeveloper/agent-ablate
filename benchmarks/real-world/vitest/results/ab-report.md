# agent-ablate run report — `real-vitest-dev-vitest`

- **Run ID:** `20261230-212207-run-dgnp`
- **Timestamp:** 2026-12-30T18:37:33.893Z
- **Suite:** `benchmarks/real-world/vitest/agent-ablate.yaml`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Avg Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline (claude) | claude (`claude-opus-5-6`) | 5/5 (100.0%) | control | — | 531.8k | 88.8% | 13.8 | 141.7s | $0.7246 |
| agents-md (claude) | claude (`claude-opus-5-6`) | 5/5 (100.0%) | 0.0pp | — | 797.8k | 90.3% | 14.8 | 175.0s | $0.9607 |
| baseline (codex) | codex | 4/5 (80.0%) | control | — | 593.9k | 96.2% | 1.0 | 103.9s | $0.1262 |
| agents-md (codex) | codex | 4/5 (80.0%) | 0.0pp | — | 755.2k | 95.9% | 1.0 | 99.3s | $0.1552 |

## Per-Task Results

| Task | baseline (claude) | agents-md (claude) | baseline (codex) | agents-md (codex) |
| --- | --- | --- | --- | --- |
| `vitest-mocker-evict-url-id` | PASS | PASS | PASS | PASS |
| `vitest-random-float-max-value` | PASS | PASS | PASS | PASS |
| `vitest-runner-retention` | PASS | PASS | PASS | PASS |
| `vitest-virtual-module-cache` | PASS | PASS | PASS | PASS |
| `vitest-preparse-skipif-runif` | PASS | PASS | FAIL | FAIL |
