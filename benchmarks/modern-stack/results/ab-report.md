# agent-ablate run report — `modern-stack`

- **Run ID:** `20261230-122418-run-q1mi`
- **Timestamp:** 2026-12-30T09:31:09.993Z
- **Suite:** `/Users/port/.gemini/antigravity/scratch/skilldiff/benchmarks/modern-stack/skilldiff.yaml`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Total Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline (claude) | claude | 11/12 (91.7%) | control | — | 90.4k | 85.9% | 3.6 | 22.5s | $1.76 |
| agents-md (claude) | claude | 11/12 (91.7%) | 0.0pp | — | 88.7k | 84.9% | 3.9 | 18.0s | $1.78 |
| skills (claude) | claude | 11/12 (91.7%) | 0.0pp | 100.0% | 91.3k | 85.9% | 6.2 | 23.8s | $1.78 |
| baseline (codex) | codex | 10/12 (83.3%) | control | — | 81.6k | 89.7% | 1.0 | 20.8s | $0.3044 |
| agents-md (codex) | codex | 11/12 (91.7%) | +8.3pp | — | 75.5k | 88.5% | 1.0 | 19.1s | $0.2870 |
| skills (codex) | codex | 11/12 (91.7%) | +8.3pp | 100.0% | 78.6k | 90.3% | 1.0 | 21.3s | $0.2844 |

## Per-Task Results

| Task | baseline (claude) | agents-md (claude) | skills (claude) | baseline (codex) | agents-md (codex) | skills (codex) |
| --- | --- | --- | --- | --- | --- | --- |
| `zod-v4-formats-errors` | PASS | PASS | PASS (trig 1/1) | PASS | PASS | PASS (trig 1/1) |
| `zod-v4-treeify-stringbool` | PASS | PASS | PASS (trig 1/1) | PASS | PASS | PASS (trig 1/1) |
| `zod-v4-record-strict` | PASS | PASS | PASS (trig 1/1) | FAIL | PASS | PASS (trig 1/1) |
| `tailwind-v4-theme-tokens` | PASS | PASS | PASS (trig 1/1) | PASS | PASS | PASS (trig 1/1) |
| `tailwind-v4-custom-variant-utility` | PASS | PASS | PASS (trig 1/1) | PASS | PASS | PASS (trig 1/1) |
| `tailwind-v4-renamed-utilities` | PASS | PASS | PASS (trig 1/1) | PASS | PASS | PASS (trig 1/1) |
| `drizzle-pgtable-array-indexes` | PASS | PASS | PASS (trig 1/1) | PASS | PASS | PASS (trig 1/1) |
| `drizzle-upsert-returning` | PASS | PASS | PASS (trig 1/1) | PASS | PASS | PASS (trig 1/1) |
| `drizzle-subquery-cte` | PASS | PASS | PASS (trig 1/1) | PASS | PASS | PASS (trig 1/1) |
| `nextjs-16-async-request-apis` | FAIL | FAIL | FAIL (trig 1/1) | FAIL | FAIL | FAIL (trig 1/1) |
| `nextjs-16-proxy-migration` | PASS | PASS | PASS (trig 1/1) | PASS | PASS | PASS (trig 1/1) |
| `nextjs-16-use-cache-tags` | PASS | PASS | PASS (trig 1/1) | PASS | PASS | PASS (trig 1/1) |
