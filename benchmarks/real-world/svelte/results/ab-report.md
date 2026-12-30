# agent-ablate run report — `real-sveltejs-svelte`

- **Run ID:** `20261230-210445-run-6g0z`
- **Timestamp:** 2026-12-30T18:23:52.630Z
- **Suite:** `benchmarks/real-world/svelte/agent-ablate.yaml`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Avg Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline (claude) | claude (`claude-opus-5-6`) | 5/5 (100.0%) | control | — | 243.2k | 86.0% | 8.8 | 180.4s | $0.3994 |
| agents-md (claude) | claude (`claude-opus-5-6`) | 4/5 (80.0%) | -20.0pp | — | 186.4k | 82.1% | 7.2 | 197.8s | $0.3711 |
| baseline (codex) | codex | 4/5 (80.0%) | control | — | 315.4k | 92.3% | 1.0 | 77.9s | $0.0837 |
| agents-md (codex) | codex | 4/5 (80.0%) | 0.0pp | — | 426.3k | 94.2% | 1.0 | 104.6s | $0.1000 |

## Per-Task Results

| Task | baseline (claude) | agents-md (claude) | baseline (codex) | agents-md (codex) |
| --- | --- | --- | --- | --- |
| `svelte-opaque-url-pathname` | PASS | PASS | PASS | PASS |
| `svelte-keyframes-whitespace` | PASS | PASS | PASS | PASS |
| `svelte-html-entity-whitespace-trim` | PASS | FAIL | FAIL | FAIL |
| `svelte-derived-store-32-inputs` | PASS | PASS | PASS | PASS |
| `svelte-css-invalid-escape` | PASS | PASS | PASS | PASS |
