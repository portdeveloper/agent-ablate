# agent-ablate ablate report — `real-vitest-dev-vitest`

- **Run ID:** `20261230-161451-ablate-vwx3`
- **Timestamp:** 2026-12-30T13:35:06.977Z
- **Suite:** `/tmp/agent-ablate-runs/vitest-suite.yaml`
- **Ablation target:** `/tmp/agent-ablate-repos/vitest/AGENTS.md`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Total Cost | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| full (AGENTS.md) | codex | 2/2 (100.0%) | control | — | 523.1k | 93.9% | 1.0 | 84.4s | $0.2522 | **control** |
| without "If you are an AI agent" | codex | 2/2 (100.0%) | 0.0pp | — | 501.2k | 94.9% | 1.0 | 87.5s | $0.2322 | **DEAD WEIGHT** |
| without "Project Overview" | codex | 2/2 (100.0%) | 0.0pp | — | 467.9k | 93.7% | 1.0 | 79.8s | $0.2290 | **DEAD WEIGHT** |
| without "Setup and Development" | codex | 2/2 (100.0%) | 0.0pp | — | 733.6k | 95.4% | 1.0 | 93.9s | $0.3156 | **HELPFUL** |
| without "Testing" | codex | 2/2 (100.0%) | 0.0pp | — | 349.1k | 92.0% | 1.0 | 53.8s | $0.1831 | **HARMFUL** |
| without "Project Structure" | codex | 2/2 (100.0%) | 0.0pp | — | 525.2k | 93.9% | 1.0 | 77.7s | $0.2470 | **DEAD WEIGHT** |
| without "Code Style and Conventions" | codex | 2/2 (100.0%) | 0.0pp | — | 484.0k | 94.1% | 1.0 | 66.5s | $0.2326 | **DEAD WEIGHT** |
| without "Common Workflows" | codex | 2/2 (100.0%) | 0.0pp | — | 421.2k | 93.1% | 1.0 | 76.6s | $0.2192 | **HARMFUL** |
| without "Generated Files and CI Checks" | codex | 2/2 (100.0%) | 0.0pp | — | 467.1k | 93.4% | 1.0 | 69.7s | $0.2354 | **DEAD WEIGHT** |
| without "Dependencies and Tools" | codex | 2/2 (100.0%) | 0.0pp | — | 346.4k | 92.0% | 1.0 | 58.7s | $0.1915 | **HARMFUL** |
| without "Browser Testing" | codex | 2/2 (100.0%) | 0.0pp | — | 495.4k | 93.5% | 1.0 | 72.3s | $0.2431 | **DEAD WEIGHT** |
| without "Performance Considerations" | codex | 2/2 (100.0%) | 0.0pp | — | 571.4k | 93.4% | 1.0 | 75.6s | $0.2707 | **DEAD WEIGHT** |
| without "Troubleshooting" | codex | 2/2 (100.0%) | 0.0pp | — | 489.1k | 93.8% | 1.0 | 66.7s | $0.2369 | **DEAD WEIGHT** |
| without "Commit Messages and PR Titles" | codex | 2/2 (100.0%) | 0.0pp | — | 468.5k | 93.9% | 1.0 | 65.4s | $0.2244 | **DEAD WEIGHT** |
| without "PR Limitations" | codex | 2/2 (100.0%) | 0.0pp | — | 513.6k | 94.3% | 1.0 | 69.4s | $0.2422 | **DEAD WEIGHT** |

## Per-Task Results

| Task | full (AGENTS.md) | without "If you are an AI agent" | without "Project Overview" | without "Setup and Development" | without "Testing" | without "Project Structure" | without "Code Style and Conventions" | without "Common Workflows" | without "Generated Files and CI Checks" | without "Dependencies and Tools" | without "Browser Testing" | without "Performance Considerations" | without "Troubleshooting" | without "Commit Messages and PR Titles" | without "PR Limitations" |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `vitest-mocker-evict-url-id` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| `vitest-random-float-max-value` | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

## Ablation Summary

- **Essential (0):** none
- **Helpful / Efficiency (1):** `Setup and Development`
- **Dead weight (10):** `If you are an AI agent`, `Project Overview`, `Project Structure`, `Code Style and Conventions`, `Generated Files and CI Checks`, `Browser Testing`, `Performance Considerations`, `Troubleshooting`, `Commit Messages and PR Titles`, `PR Limitations`
- **Harmful (3):** `Testing`, `Common Workflows`, `Dependencies and Tools`
