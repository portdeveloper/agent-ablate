# agent-ablate ablate report — `real-sveltejs-svelte`

- **Run ID:** `20261230-211259-ablate-7v35`
- **Timestamp:** 2026-12-30T18:28:14.410Z
- **Suite:** `benchmarks/real-world/svelte/agent-ablate.yaml`
- **Ablation target:** `repo/AGENTS.md`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Avg Cost | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| full (AGENTS.md) | codex | 2/3 (66.7%) | control | — | 389.5k | 93.4% | 1.0 | 107.3s | $0.0974 | **control** |
| without "Security Policy" | codex | 2/3 (66.7%) | 0.0pp | — | 491.2k | 94.9% | 1.0 | 111.2s | $0.1109 | **HELPFUL** |
| without "Quick Reference" | codex | 2/3 (66.7%) | 0.0pp | — | 290.7k | 91.6% | 1.0 | 66.6s | $0.0816 | **HARMFUL** |
| without "Tests" | codex | 2/3 (66.7%) | 0.0pp | — | 191.0k | 88.7% | 1.0 | 43.7s | $0.0610 | **HARMFUL** |
| without "Pull requests" | codex | 2/3 (66.7%) | 0.0pp | — | 402.5k | 93.5% | 1.0 | 80.5s | $0.1000 | **DEAD WEIGHT** |
| without "Brevity" | codex | 2/3 (66.7%) | 0.0pp | — | 357.5k | 92.7% | 1.0 | 69.9s | $0.0929 | **DEAD WEIGHT** |

## Per-Task Results

| Task | full (AGENTS.md) | without "Security Policy" | without "Quick Reference" | without "Tests" | without "Pull requests" | without "Brevity" |
| --- | --- | --- | --- | --- | --- | --- |
| `svelte-keyframes-whitespace` | PASS | PASS | PASS | PASS | PASS | PASS |
| `svelte-html-entity-whitespace-trim` | FAIL | FAIL | FAIL | FAIL | FAIL | FAIL |
| `svelte-css-invalid-escape` | PASS | PASS | PASS | PASS | PASS | PASS |

## Ablation Summary

- **Essential (0):** none
- **Helpful / Efficiency (1):** `Security Policy`
- **Dead weight (2):** `Pull requests`, `Brevity`
- **Harmful (2):** `Quick Reference`, `Tests`
