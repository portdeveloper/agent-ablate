# agent-ablate ablate report — `modern-stack`

- **Run ID:** `20261230-123155-ablate-as54`
- **Timestamp:** 2026-12-30T09:34:06.305Z
- **Suite:** `/Users/port/.gemini/antigravity/scratch/skilldiff/benchmarks/modern-stack/skilldiff.yaml`
- **Ablation target:** `benchmarks/modern-stack/AGENTS.md`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Total Cost | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| full (AGENTS.md) | codex | 4/4 (100.0%) | control | — | 76.0k | 89.3% | 1.0 | 19.7s | $0.0930 | **control** |
| without "Zod v4" | codex | 3/4 (75.0%) | -25.0pp | — | 69.3k | 89.0% | 1.0 | 18.3s | $0.0873 | **ESSENTIAL** |
| without "Tailwind CSS v4" | codex | 4/4 (100.0%) | 0.0pp | — | 76.7k | 88.9% | 1.0 | 21.0s | $0.0975 | **DEAD WEIGHT** |
| without "Drizzle ORM" | codex | 4/4 (100.0%) | 0.0pp | — | 79.5k | 90.3% | 1.0 | 19.6s | $0.0931 | **DEAD WEIGHT** |
| without "Next.js 16" | codex | 4/4 (100.0%) | 0.0pp | — | 65.7k | 87.3% | 1.0 | 17.9s | $0.0869 | **DEAD WEIGHT** |
| without "General Code Style" | codex | 4/4 (100.0%) | 0.0pp | — | 64.8k | 88.0% | 1.0 | 18.0s | $0.0860 | **DEAD WEIGHT** |

## Per-Task Results

| Task | full (AGENTS.md) | without "Zod v4" | without "Tailwind CSS v4" | without "Drizzle ORM" | without "Next.js 16" | without "General Code Style" |
| --- | --- | --- | --- | --- | --- | --- |
| `zod-v4-record-strict` | PASS | FAIL | PASS | PASS | PASS | PASS |
| `tailwind-v4-renamed-utilities` | PASS | PASS | PASS | PASS | PASS | PASS |
| `drizzle-pgtable-array-indexes` | PASS | PASS | PASS | PASS | PASS | PASS |
| `nextjs-16-async-request-apis` | PASS | PASS | PASS | PASS | PASS | PASS |

## Ablation Summary

- **Essential (1):** `Zod v4`
- **Dead weight (4):** `Tailwind CSS v4`, `Drizzle ORM`, `Next.js 16`, `General Code Style`
- **Harmful (0):** none
