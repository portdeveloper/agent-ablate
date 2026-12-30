# skilldiff run report — `real-mcp-typescript-sdk`

- **Run ID:** `20261230-133229-run-itjj`
- **Timestamp:** 2026-12-30T10:44:36.583Z
- **Suite:** `/tmp/skilldiff-real-evals/mcp-suite.yaml`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Total Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline (claude) | claude | 2/5 (40.0%) | control | — | 396.4k | 87.4% | 10.6 | 152.9s | $5.38 |
| claude-md (claude) | claude | 2/5 (40.0%) | 0.0pp | — | 443.2k | 88.1% | 11.8 | 160.7s | $4.35 |
| baseline (codex) | codex | 2/5 (40.0%) | control | — | 241.2k | 94.0% | 1.0 | 58.4s | $0.3032 |
| claude-md (codex) | codex | 2/5 (40.0%) | 0.0pp | — | 187.0k | 92.0% | 1.0 | 50.2s | $0.2662 |

## Per-Task Results

| Task | baseline (claude) | claude-md (claude) | baseline (codex) | claude-md (codex) |
| --- | --- | --- | --- | --- |
| `mcp-uri-template-multi` | FAIL | FAIL | FAIL | FAIL |
| `mcp-ajv-leak` | PASS | PASS | PASS | PASS |
| `mcp-elicitation-own-fields` | FAIL | FAIL | FAIL | FAIL |
| `mcp-bearer-global-response` | FAIL | FAIL | FAIL | FAIL |
| `mcp-async-onprogress-error` | PASS | PASS | PASS | PASS |
