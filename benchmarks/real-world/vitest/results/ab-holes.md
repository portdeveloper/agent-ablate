# Holes Digest — `real-vitest-dev-vitest` (20261230-155704-run-vb24)

Deterministic failure harvest: **2** failed trial(s) out of **20** total.

## Task: `vitest-preparse-skipif-runif` (2 failed trials)

**Prompt:**

> Bug report: With `preParse: true`, `getTestCall` in `packages/vitest/src/node/testCalls.ts` unconditionally marks `skipIf` and `runIf` test/suite calls with `mode = 'skip'`, preventing them from being executed at runtime (and breaking chains like `test.skip.skipIf(false)`, `test.skipIf(false).skip`, or `test.only.skipIf(false)` across files). Meanwhile, type tests (`pool === 'typescript'` in `packages/vitest/src/node/ast-collect.ts`) are never executed at runtime so conditional tests there should still be marked `'skip'`.
> Fix `packages/vitest/src/node/testCalls.ts` and `packages/vitest/src/node/ast-collect.ts` so `skipIf`/`runIf` conditions are evaluated at runtime under `preParse: true` while keeping `pool === 'typescript'` conditional tests skipped.

### Arm `baseline-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'git checkout HEAD -- test/e2e/test/pre-parse.test.ts' EXIT
git show cd736f1:test/e2e/test/pre-parse.test.ts > test/e2e/test/pre-parse.test.ts
pnpm --filter vitest build
CI=true pnpm --dir test/e2e test pre-parse.test.ts -t "skipIf"`
- **Artifacts:** `failures/baseline-codex/vitest-preparse-skipif-runif-trial-1`

**Verifier output (tail):**
```text
... (34 earlier lines omitted)
[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m [30m[45m main [49m[39m test/pre-parse.test.ts[2m:443[22m[2m > [22mevaluates skipIf and runIf conditions at runtime
[31m[1mError[22m: Snapshot `evaluates skipIf and runIf conditions at runtime 1` mismatched[39m

- Expected
+ Received

@@ -1,8 +1,8 @@
  {
    "override.test.js": {
-     "runs": "passed",
+     "runs": "skipped",
    },
    "run-if.test.js": {
      "runs": "passed",
      "skips": "skipped",
    },

[36m [2m❯[22m test/pre-parse.test.ts:[2m475:22[22m[39m
    [90m473|[39m
    [90m474|[39m   [34mexpect[39m(stderr)[33m.[39m[34mtoBe[39m([32m''[39m)
    [90m475|[39m   [34mexpect[39m([34mtestTree[39m())[33m.[39m[34mtoMatchInlineSnapshot[39m([32m`
    [90m   |[39m                      [31m^[39m
    [90m476|[39m     {
    [90m477|[39m       "override.test.js": {

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m  Snapshots [22m [1m[31m1 failed[39m[22m
[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[2m | [22m[33m10 skipped[39m[90m (12)[39m
[2mType Errors [22m [2mno errors[22m
[2m       Seed [22m 150635873502982
[2m      Cache [22m [33m3 transformed[39m
[2m   Start at [22m 16:24:22
[2m   Duration [22m 1.69s[2m (tests 65%, import 35%)[22m

[ELIFECYCLE] Test failed. See above for more details.
```

**Agent diff stat:**
```text
packages/vitest/src/node/ast-collect.ts                  |  3 +++
 packages/vitest/src/node/testCalls.ts                    |  4 ++--
 test/e2e/test/static-collect.test.ts                     | 16 ++++++++--------
 .../conditional.test.js                                  | 11 +++++++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  1 +
 .../b.test.js                                            |  1 +
 .../vitest.config.js                                     |  1 +
 .../tsconfig.json                                        |  1 +
 .../types.test-d.ts                                      |  7 +++++++
 .../vitest.config.js                                     |  1 +
 .../conditional.test.js                                  | 11 +++++++++++
 .../vitest.config.js                                     |  1 +
 .../tsconfig.json                                        |  1 +
 .../types.test-d.ts                                      |  7 +++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  1 +
 .../b.test.js                                            |  1 +
 .../vitest.config.js                                     |  1 +
 .../conditional.test.js                                  | 11 +++++++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  1 +
 .../b.test.js                                            |  1 +
 .../vitest.config.js                                     |  1 +
 .../tsconfig.json                                        |  1 +
 .../types.test-d.ts                                      |  7 +++++++
 .../vitest.config.js                                     |  1 +
 27 files changed, 85 insertions(+), 10 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/vitest/src/node/ast-collect.ts b/packages/vitest/src/node/ast-collect.ts
index 929e624..d51eb6f 100644
--- a/packages/vitest/src/node/ast-collect.ts
+++ b/packages/vitest/src/node/ast-collect.ts
@@ -169,6 +169,9 @@ function createFileTask(
     .forEach((definition) => {
       const latestSuite = updateLatestSuite(definition.start)
       let mode = definition.mode
+      if (pool === 'typescript' && definition.conditional) {
+        mode = 'skip'
+      }
       if (latestSuite.mode !== 'run') {
         // inherit suite mode, if it's set
         mode = latestSuite.mode
diff --git a/packages/vitest/src/node/testCalls.ts b/packages/vitest/src/node/testCalls.ts
index 94f82f3..d09cada 100644
--- a/packages/vitest/src/node/testCalls.ts
+++ b/packages/vitest/src/node/testCalls.ts
@@ -4,6 +4,7 @@ export interface TestCall {
   name: string
   type: 'suite' | 'test'
   mode: 'run' | 'skip' | 'only' | 'todo'
+  conditional: boolean
   dynamic: boolean
   concurrent: boolean | undefined
   tags: string[]
@@ -162,8 +163,6 @@ export function getTestCall(node: any, code: string): TestCall | undefined {
   for (const prop of properties) {
     if (prop === 'skip' || prop === 'only' || prop === 'todo') {
       mode = prop
-    } else if (prop === 'skipIf' || prop === 'runIf') {
-      mode = 'skip'
     }
   }
   let concurrent = properties.includes('concurrent') || undefined
@@ -257,6 +256,7 @@ export function getTestCall(node: any, code: string): TestCall | undefined {
         ? 'suite'
         : 'test',
     mode,
+    conditional: properties.includes('skipIf') || properties.includes('runIf'),
     dynamic,
     concurrent,
     tags,
diff --git a/test/e2e/test/static-collect.test.ts b/test/e2e/test/static-collect.test.ts
index b2e3735..792bebd 100644
--- a/test/e2e/test/static-collect.test.ts
+++ b/test/e2e/test/static-collect.test.ts
@@ -1566,16 +1566,16 @@ test('collects tests with runIf modifier', async () => {
           "fullName": "runIf tests > also conditional",
           "id": "1709388417_0_1",
           "location": "6:23",
-          "mode": "skip",
-          "state": "skipped",
+          "mode": "run",
+          "state": "pending",
         },
         "runs conditionally": {
           "errors": [],
           "fullName": "runIf tests > runs conditionally",
           "id": "1709388417_0_0",
           "location": "5:22",
-          "mode": "skip",
-          "state": "skipped",
+          "mode": "run",
+          "state": "pending",
         },
       },
     }
@@ -1602,16 +1602,16 @@ test('collects tests with skipIf modifier', async () => {
           "fullName": "skipIf tests > also conditional skip",
           "id": "1709388417_0_1",
           "location": "6:24",
-          "mode": "skip",
-          "state": "skipped",
+          "mode": "run",
+          "state": "pending",
         },
         "skips conditionally": {
           "errors": [],
           "fullName": "skipIf tests > skips conditionally"
... (truncated 11668 chars; see full git.diff)
```

### Arm `agents-md-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'git checkout HEAD -- test/e2e/test/pre-parse.test.ts' EXIT
git show cd736f1:test/e2e/test/pre-parse.test.ts > test/e2e/test/pre-parse.test.ts
pnpm --filter vitest build
CI=true pnpm --dir test/e2e test pre-parse.test.ts -t "skipIf"`
- **Artifacts:** `failures/agents-md-codex/vitest-preparse-skipif-runif-trial-1`

**Verifier output (tail):**
```text
... (34 earlier lines omitted)
[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m [30m[45m main [49m[39m test/pre-parse.test.ts[2m:443[22m[2m > [22mevaluates skipIf and runIf conditions at runtime
[31m[1mError[22m: Snapshot `evaluates skipIf and runIf conditions at runtime 1` mismatched[39m

- Expected
+ Received

@@ -1,8 +1,8 @@
  {
    "override.test.js": {
-     "runs": "passed",
+     "runs": "skipped",
    },
    "run-if.test.js": {
      "runs": "passed",
      "skips": "skipped",
    },

[36m [2m❯[22m test/pre-parse.test.ts:[2m475:22[22m[39m
    [90m473|[39m
    [90m474|[39m   [34mexpect[39m(stderr)[33m.[39m[34mtoBe[39m([32m''[39m)
    [90m475|[39m   [34mexpect[39m([34mtestTree[39m())[33m.[39m[34mtoMatchInlineSnapshot[39m([32m`
    [90m   |[39m                      [31m^[39m
    [90m476|[39m     {
    [90m477|[39m       "override.test.js": {

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m  Snapshots [22m [1m[31m1 failed[39m[22m
[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[2m | [22m[33m10 skipped[39m[90m (12)[39m
[2mType Errors [22m [2mno errors[22m
[2m       Seed [22m 94899117689494
[2m      Cache [22m [33m3 transformed[39m
[2m   Start at [22m 16:30:40
[2m   Duration [22m 981ms[2m (tests 80%, import 19%, transform 1%)[22m

[ELIFECYCLE] Test failed. See above for more details.
```

**Agent diff stat:**
```text
packages/vitest/src/node/ast-collect.ts                  |  2 +-
 packages/vitest/src/node/testCalls.ts                    |  4 ++--
 test/e2e/test/static-collect.test.ts                     | 16 ++++++++--------
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../tsconfig.json                                        |  1 +
 .../types.test-d.ts                                      |  7 +++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            | 13 +++++++++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../tsconfig.json                                        |  1 +
 .../types.test-d.ts                                      |  7 +++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  4 ++++
 .../b.test.js                                            |  4 ++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  4 ++++
 .../b.test.js                                            |  4 ++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  4 ++++
 .../b.test.js                                            |  4 ++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            | 13 +++++++++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  4 ++++
 .../b.test.js                                            |  4 ++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  4 ++++
 .../b.test.js                                            |  4 ++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../tsconfig.json                                        |  1 +
 .../types.test-d.ts                                      |  7 +++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../tsconfig.json                                        |  1 +
 .../types.test-d.ts                                      |  7 +++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  4 ++++
 .../b.test.js                                            |  4 ++++
 .../vitest.config.js                                     |  1 +
 .../tsconfig.json                                        |  1 +
 .../types.test-d.ts                                      |  7 +++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            | 13 +++++++++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  4 ++++
 .../b.test.js                                            |  4 ++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../tsconfig.json                                        |  1 +
 .../types.test-d.ts                                      |  7 +++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../tsconfig.json                                        |  1 +
 .../types.test-d.ts                                      |  7 +++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            | 13 +++++++++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            | 13 +++++++++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            | 13 +++++++++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            | 13 +++++++++++++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  2 ++
 .../b.test.js                                            |  2 ++
 .../vitest.config.js                                     |  1 +
 .../a.test.js                                            |  3 +++
 .../b.test.js                                            |  3 +++
 .../vitest.config.js                                     |  1 +
 269 files changed, 641 insertions(+), 11 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/vitest/src/node/ast-collect.ts b/packages/vitest/src/node/ast-collect.ts
index 929e624..fe9821f 100644
--- a/packages/vitest/src/node/ast-collect.ts
+++ b/packages/vitest/src/node/ast-collect.ts
@@ -168,7 +168,7 @@ function createFileTask(
     .sort((a, b) => a.start - b.start)
     .forEach((definition) => {
       const latestSuite = updateLatestSuite(definition.start)
-      let mode = definition.mode
+      let mode = pool === 'typescript' && definition.conditional ? 'skip' : definition.mode
       if (latestSuite.mode !== 'run') {
         // inherit suite mode, if it's set
         mode = latestSuite.mode
diff --git a/packages/vitest/src/node/testCalls.ts b/packages/vitest/src/node/testCalls.ts
index 94f82f3..4111acd 100644
--- a/packages/vitest/src/node/testCalls.ts
+++ b/packages/vitest/src/node/testCalls.ts
@@ -5,6 +5,7 @@ export interface TestCall {
   type: 'suite' | 'test'
   mode: 'run' | 'skip' | 'only' | 'todo'
   dynamic: boolean
+  conditional: boolean
   concurrent: boolean | undefined
   tags: string[]
 }
@@ -162,8 +163,6 @@ export function getTestCall(node: any, code: string): TestCall | undefined {
   for (const prop of properties) {
     if (prop === 'skip' || prop === 'only' || prop === 'todo') {
       mode = prop
-    } else if (prop === 'skipIf' || prop === 'runIf') {
-      mode = 'skip'
     }
   }
   let concurrent = properties.includes('concurrent') || undefined
@@ -258,6 +257,7 @@ export function getTestCall(node: any, code: string): TestCall | undefined {
         : 'test',
     mode,
     dynamic,
+    conditional: properties.includes('skipIf') || properties.includes('runIf'),
     concurrent,
     tags,
   }
diff --git a/test/e2e/test/static-collect.test.ts b/test/e2e/test/static-collect.test.ts
index b2e3735..792bebd 100644
--- a/test/e2e/test/static-collect.test.ts
+++ b/test/e2e/test/static-collect.test.ts
@@ -1566,16 +1566,16 @@ test('collects tests with runIf modifier', async () => {
           "fullName": "runIf tests > also conditional",
           "id": "1709388417_0_1",
           "location": "6:23",
-          "mode": "skip",
-          "state": "skipped",
+          "mode": "run",
+          "state": "pending",
         },
         "runs conditionally": {
           "errors": [],
           "fullName": "runIf tests > runs conditionally",
           "id": "1709388417_0_0",
           "location": "5:22",
-          "mode": "skip",
-          "state": "skipped",
+          "mode": "run",
+          "state": "pending",
         },
       },
     }
@@ -1602,16 +1602,16 @@ test('collects tests with skipIf modifier', async () => {
           "fullName": "skipIf tests > also conditional skip",
           "id": "1709388417_0_1",
           "location": "6:24",
-          "mode": "skip",
-          "state": "skipped",
+          "mode": "run",
+          "state": "pending",
         },
         "skips conditionally": {
           "errors": [],
           "fullName": "skipIf tests > skips co
... (truncated 105217 chars; see full git.diff)
```
