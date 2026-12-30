# agent-ablate ablate report — `modern-stack`

- **Run ID:** `20261230-210022-ablate-jjzo`
- **Timestamp:** 2026-12-30T18:12:36.076Z
- **Suite:** `benchmarks/modern-stack/agent-ablate.yaml`
- **Ablation target:** `benchmarks/modern-stack/AGENTS.md`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Avg Cost | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| full (AGENTS.md) | codex | 12/12 (100.0%) | control | — | 78.5k | 78.0% | 1.0 | 24.2s | $0.0349 | **control** |
| without "Zod v4" | codex | 12/12 (100.0%) | 0.0pp | — | 77.6k | 77.0% | 1.0 | 22.0s | $0.0350 | **DEAD WEIGHT** |
| without "Tailwind CSS v4" | codex | 12/12 (100.0%) | 0.0pp | — | 74.8k | 76.7% | 1.0 | 22.8s | $0.0339 | **DEAD WEIGHT** |
| without "Drizzle ORM" | codex | 11/12 (91.7%) | -8.3pp | — | 85.8k | 80.1% | 1.0 | 28.9s | $0.0354 | **ESSENTIAL** |
| without "Next.js 16" | codex | 12/12 (100.0%) | 0.0pp | — | 79.7k | 81.2% | 1.0 | 29.6s | $0.0316 | **HELPFUL** |
| without "General Code Style" | codex | 12/12 (100.0%) | 0.0pp | — | 79.0k | 77.8% | 1.0 | 29.0s | $0.0348 | **HELPFUL** |

## Per-Task Results

| Task | full (AGENTS.md) | without "Zod v4" | without "Tailwind CSS v4" | without "Drizzle ORM" | without "Next.js 16" | without "General Code Style" |
| --- | --- | --- | --- | --- | --- | --- |
| `zod-v4-formats-errors` | PASS | PASS | PASS | PASS | PASS | PASS |
| `zod-v4-treeify-stringbool` | PASS | PASS | PASS | PASS | PASS | PASS |
| `zod-v4-record-strict` | PASS | PASS | PASS | PASS | PASS | PASS |
| `tailwind-v4-theme-tokens` | PASS | PASS | PASS | PASS | PASS | PASS |
| `tailwind-v4-custom-variant-utility` | PASS | PASS | PASS | PASS | PASS | PASS |
| `tailwind-v4-renamed-utilities` | PASS | PASS | PASS | PASS | PASS | PASS |
| `drizzle-pgtable-array-indexes` | PASS | PASS | PASS | PASS | PASS | PASS |
| `drizzle-upsert-returning` | PASS | PASS | PASS | PASS | PASS | PASS |
| `drizzle-subquery-cte` | PASS | PASS | PASS | FAIL | PASS | PASS |
| `nextjs-16-async-request-apis` | PASS | PASS | PASS | PASS | PASS | PASS |
| `nextjs-16-proxy-migration` | PASS | PASS | PASS | PASS | PASS | PASS |
| `nextjs-16-use-cache-tags` | PASS | PASS | PASS | PASS | PASS | PASS |

## Ablation Summary

- **Essential (1):** `Drizzle ORM`
- **Helpful / Efficiency (2):** `Next.js 16`, `General Code Style`
- **Dead weight (2):** `Zod v4`, `Tailwind CSS v4`
- **Harmful (0):** none
