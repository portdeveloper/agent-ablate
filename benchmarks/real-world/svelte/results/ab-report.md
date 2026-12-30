# agent-ablate run report — `real-sveltejs-svelte`

- **Run ID:** `20261230-154745-run-hqzp`
- **Timestamp:** 2026-12-30T13:14:31.604Z
- **Suite:** `/tmp/agent-ablate-runs/svelte-suite.yaml`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Total Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline (claude) | claude | 5/5 (100.0%) | control | — | 195.4k | 83.6% | 8.0 | 157.3s | $2.55 |
| agents-md (claude) | claude | 5/5 (100.0%) | 0.0pp | — | 182.7k | 81.2% | 5.4 | 192.9s | $2.88 |
| baseline (codex) | codex | 4/5 (80.0%) | control | — | 296.2k | 95.3% | 1.0 | 72.5s | $0.3569 |
| agents-md (codex) | codex | 4/5 (80.0%) | 0.0pp | — | 311.5k | 95.2% | 1.0 | 99.2s | $0.2817 |

## Per-Task Results

| Task | baseline (claude) | agents-md (claude) | baseline (codex) | agents-md (codex) |
| --- | --- | --- | --- | --- |
| `svelte-opaque-url-pathname` | PASS | PASS | PASS | PASS |
| `svelte-keyframes-whitespace` | PASS | PASS | PASS | PASS |
| `svelte-html-entity-whitespace-trim` | PASS | PASS | FAIL | FAIL |
| `svelte-derived-store-32-inputs` | PASS | PASS | PASS | PASS |
| `svelte-css-invalid-escape` | PASS | PASS | PASS | PASS |
