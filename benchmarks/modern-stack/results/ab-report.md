# agent-ablate run report — `modern-stack`

- **Run ID:** `20261230-210020-run-x0me`
- **Timestamp:** 2026-12-30T18:04:35.076Z
- **Suite:** `benchmarks/modern-stack/agent-ablate.yaml`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Avg Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline (claude) | claude (`claude-opus-5-6`) | 12/12 (100.0%) | control | — | 87.8k | 85.5% | 3.8 | 21.7s | $0.1461 |
| agents-md (claude) | claude (`claude-opus-5-6`) | 12/12 (100.0%) | 0.0pp | — | 88.8k | 84.8% | 3.7 | 17.8s | $0.1482 |
| skills (claude) | claude (`claude-opus-5-6`) | 12/12 (100.0%) | 0.0pp | 100.0% | 88.5k | 85.6% | 5.6 | 18.6s | $0.1435 |
| baseline (codex) | codex | 11/12 (91.7%) | control | — | 86.9k | 80.2% | 1.0 | 25.4s | $0.0364 |
| agents-md (codex) | codex | 12/12 (100.0%) | +8.3pp | — | 80.3k | 78.0% | 1.0 | 22.3s | $0.0349 |
| skills (codex) | codex | 12/12 (100.0%) | +8.3pp | 100.0% | 72.2k | 76.0% | 1.0 | 22.8s | $0.0338 |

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
| `nextjs-16-async-request-apis` | PASS | PASS | PASS (trig 1/1) | PASS | PASS | PASS (trig 1/1) |
| `nextjs-16-proxy-migration` | PASS | PASS | PASS (trig 1/1) | PASS | PASS | PASS (trig 1/1) |
| `nextjs-16-use-cache-tags` | PASS | PASS | PASS (trig 1/1) | PASS | PASS | PASS (trig 1/1) |
