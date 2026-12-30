# agent-ablate ablate report — `real-sveltejs-svelte`

- **Run ID:** `20261230-160259-ablate-p9a5`
- **Timestamp:** 2026-12-30T13:22:24.039Z
- **Suite:** `/tmp/agent-ablate-runs/svelte-suite.yaml`
- **Ablation target:** `/tmp/agent-ablate-repos/svelte/AGENTS.md`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Total Cost | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| full (AGENTS.md) | codex | 2/3 (66.7%) | control | — | 329.0k | 95.3% | 1.0 | 89.5s | $0.2336 | **control** |
| without "Security Policy" | codex | 2/3 (66.7%) | 0.0pp | — | 363.3k | 95.5% | 1.0 | 102.3s | $0.2521 | **DEAD WEIGHT** |
| without "Quick Reference" | codex | 1/3 (33.3%) | -33.3pp | — | 394.8k | 95.9% | 1.0 | 147.0s | $0.1776 | **ESSENTIAL** |
| without "Tests" | codex | 2/3 (66.7%) | 0.0pp | — | 234.1k | 94.4% | 1.0 | 57.7s | $0.1762 | **HARMFUL** |
| without "Pull requests" | codex | 2/3 (66.7%) | 0.0pp | — | 386.7k | 95.7% | 1.0 | 93.2s | $0.2679 | **DEAD WEIGHT** |
| without "Brevity" | codex | 2/3 (66.7%) | 0.0pp | — | 465.5k | 96.4% | 1.0 | 109.6s | $0.2966 | **HELPFUL** |

## Per-Task Results

| Task | full (AGENTS.md) | without "Security Policy" | without "Quick Reference" | without "Tests" | without "Pull requests" | without "Brevity" |
| --- | --- | --- | --- | --- | --- | --- |
| `svelte-keyframes-whitespace` | PASS | PASS | PASS | PASS | PASS | PASS |
| `svelte-html-entity-whitespace-trim` | FAIL | FAIL | FAIL | FAIL | FAIL | FAIL |
| `svelte-css-invalid-escape` | PASS | PASS | FAIL | PASS | PASS | PASS |

## Ablation Summary

- **Essential (1):** `Quick Reference`
- **Helpful / Efficiency (1):** `Brevity`
- **Dead weight (2):** `Security Policy`, `Pull requests`
- **Harmful (1):** `Tests`
