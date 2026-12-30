# Holes Digest — `modern-stack` (20261230-210020-run-x0me)

Deterministic failure harvest: **1** failed trial(s) out of **72** total.

## Task: `zod-v4-record-strict` (1 failed trial)

**Prompt:**

> Update `src/zod/config.ts` using idiomatic Zod v4:
> - Export `serviceConfigSchema` as a strict object schema (rejecting unknown keys) with:
>   - `serviceName`: trimmed, lowercased string using Zod v4's type-preserving transform
>   - `limits`: record mapping string keys to numeric values
> - Export `ServiceConfig = z.infer<typeof serviceConfigSchema>`.

### Arm `baseline-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `npx tsc --noEmit && node --test "$AGENT_ABLATE_SUITE_DIR/verifiers/zod-v4-record-strict.test.ts"`
- **Skills:** expected [zod-v4] | triggered [none]
- **Artifacts:** `failures/baseline/zod-v4-record-strict-trial-1`

**Verifier output (tail):**
```text
$ npx tsc --noEmit && node --test "$AGENT_ABLATE_SUITE_DIR/verifiers/zod-v4-record-strict.test.ts"
TAP version 13
# Subtest: zod-v4-record-strict: uses z.strictObject, 2-arg z.record, and .overwrite()
not ok 1 - zod-v4-record-strict: uses z.strictObject, 2-arg z.record, and .overwrite()
  ---
  duration_ms: 0.875792
  type: 'test'
  location: 'benchmarks/modern-stack/verifiers/zod-v4-record-strict.test.ts:7:1'
  failureType: 'testCodeFailure'
  error: 'Expected Zod v4 .overwrite()'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual: |-
    import { z } from "zod";
    
    export const serviceConfigSchema = z.strictObject({
      serviceName: z.string().trim().toLowerCase(),
      limits: z.record(z.string(), z.number()),
    });
    
    export type ServiceConfig = z.infer<typeof serviceConfigSchema>;
    
  operator: 'match'
  stack: |-
    TestContext.<anonymous> (file://benchmarks/modern-stack/verifiers/zod-v4-record-strict.test.ts:11:10)
    Test.runInAsyncScope (node:async_hooks:214:14)
    Test.run (node:internal/test_runner/test:1047:25)
    Test.start (node:internal/test_runner/test:944:17)
    startSubtestAfterBootstrap (node:internal/test_runner/harness:296:17)
  ...
1..1
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 101.585584
```

**Agent diff stat:**
```text
benchmarks/modern-stack/fixture/src/zod/config.ts | 7 +++----
 1 file changed, 3 insertions(+), 4 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/benchmarks/modern-stack/fixture/src/zod/config.ts b/benchmarks/modern-stack/fixture/src/zod/config.ts
index 99a1f48..e832bfd 100644
--- a/benchmarks/modern-stack/fixture/src/zod/config.ts
+++ b/benchmarks/modern-stack/fixture/src/zod/config.ts
@@ -1,9 +1,8 @@
 import { z } from "zod";
 
-// TODO: Implement strict config schema with normalized serviceName and numeric limits map.
-export const serviceConfigSchema = z.object({
-  serviceName: z.string(),
-  limits: z.object({}),
+export const serviceConfigSchema = z.strictObject({
+  serviceName: z.string().trim().toLowerCase(),
+  limits: z.record(z.string(), z.number()),
 });
 
 export type ServiceConfig = z.infer<typeof serviceConfigSchema>;
```
