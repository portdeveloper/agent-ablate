# agent-ablate run report — `real-mcp-typescript-sdk`

- **Run ID:** `20261230-210444-run-eq1j`
- **Timestamp:** 2026-12-30T18:21:57.714Z
- **Suite:** `benchmarks/real-world/mcp-typescript-sdk/agent-ablate.yaml`

| Arm | Agent | Pass Rate | Delta | Skill Trigger | Avg Tokens | Cache Hit % | Avg Turns | Avg Wall | Avg Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| baseline (claude) | claude (`claude-opus-5-6`) | 4/5 (80.0%) | control | — | 270.9k | 85.0% | 9.6 | 172.4s | $0.5013 |
| claude-md (claude) | claude (`claude-opus-5-6`) | 4/5 (80.0%) | 0.0pp | — | 304.2k | 86.5% | 11.0 | 173.1s | $0.5131 |
| baseline (codex) | codex | 4/5 (80.0%) | control | — | 224.5k | 93.6% | 1.0 | 61.3s | $0.0593 |
| claude-md (codex) | codex | 4/5 (80.0%) | 0.0pp | — | 182.0k | 92.3% | 1.0 | 56.9s | $0.0508 |

## Per-Task Results

| Task | baseline (claude) | claude-md (claude) | baseline (codex) | claude-md (codex) |
| --- | --- | --- | --- | --- |
| `mcp-uri-template-multi` | FAIL | FAIL | FAIL | FAIL |
| `mcp-ajv-leak` | PASS | PASS | PASS | PASS |
| `mcp-elicitation-own-fields` | PASS | PASS | PASS | PASS |
| `mcp-bearer-global-response` | PASS | PASS | PASS | PASS |
| `mcp-async-onprogress-error` | PASS | PASS | PASS | PASS |
