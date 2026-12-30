# agent-ablate run report — `real-mcp-typescript-sdk`

- **Run ID:** `20261230-153935-run-9jtm`
- **Timestamp:** 2026-12-30T12:56:22.885Z
- **Suite:** `/tmp/agent-ablate-runs/mcp-suite.yaml`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Total Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline (claude) | claude | 4/5 (80.0%) | control | — | 345.5k | 92.3% | 11.2 | 113.5s | $2.96 |
| claude-md (claude) | claude | 3/5 (60.0%) | -20.0pp | — | 461.7k | 92.8% | 14.4 | 173.9s | $3.30 |
| baseline (codex) | codex | 4/5 (80.0%) | control | — | 224.5k | 93.6% | 1.0 | 61.3s | $0.2964 |
| claude-md (codex) | codex | 4/5 (80.0%) | 0.0pp | — | 182.0k | 92.3% | 1.0 | 56.9s | $0.2538 |

## Per-Task Results

| Task | baseline (claude) | claude-md (claude) | baseline (codex) | claude-md (codex) |
| --- | --- | --- | --- | --- |
| `mcp-uri-template-multi` | FAIL | FAIL | FAIL | FAIL |
| `mcp-ajv-leak` | PASS | PASS | PASS | PASS |
| `mcp-elicitation-own-fields` | PASS | PASS | PASS | PASS |
| `mcp-bearer-global-response` | PASS | PASS | PASS | PASS |
| `mcp-async-onprogress-error` | PASS | FAIL | PASS | PASS |
