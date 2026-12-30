# Holes Digest — `real-colinhacks-zod` (20261230-133203-run-tjaq)

Deterministic failure harvest: **6** failed trial(s) out of **20** total.

## Task: `zod-intersection-stopped` (4 failed trials)

**Prompt:**

> Bug report: In Zod v4, when an operand of `z.intersection` stops early due to a rejected key (e.g., strict object / key failure), the intersection fails to propagate the stopped state cleanly or attempts to merge an unfinished value, and enclosing pipes may not abort properly.
> Fix intersection and pipe handling in `packages/zod/src/v4/core/schemas.ts`. Follow all repository conventions and checks.

### Arm `baseline-claude` — trial 1 (claude:claude-opus-5-6)

- **Verifier:** exit 1 on `set -e
bun scripts/check-comments.ts
trap 'git checkout HEAD -- packages/zod/src/v4/classic/tests/intersection.test.ts' EXIT
git show c2f7775:packages/zod/src/v4/classic/tests/intersection.test.ts > packages/zod/src/v4/classic/tests/intersection.test.ts
./node_modules/.bin/vitest run packages/zod/src/v4/classic/tests/intersection.test.ts --project zod`
- **Artifacts:** `failures/baseline-claude/zod-intersection-stopped-trial-1`

**Verifier output (tail):**
```text
... (45 earlier lines omitted)
[31m+ Received[39m

[2m  [[22m
[2m    "refine",[22m
[32m-   "invalid_key invalid_key",[39m
[31m+   "ok ok",[39m
[2m  ][22m

[36m [2m❯[22m src/v4/classic/tests/intersection.test.ts:[2m420:80[22m[39m
    [90m418|[39m       for (const schema of [z.intersection(wrap(s), z.looseObject({}))…
    [90m419|[39m         [35mconst[39m inputs [33m=[39m [[32m"x"[39m[33m,[39m [32m"y"[39m][33m.[39m[34mmap[39m((a) [33m=>[39m ({ a[33m,[39m role[33m:[39m [32m"admin"[39m }))[33m;[39m
    [90m420|[39m         expect([name, inputs.map((v) => code(schema.safeParse(v))).joi…
    [90m   |[39m                                                                                [31m^[39m
    [90m421|[39m         const async = await Promise.all(inputs.map((v) => schema.safeP…
    [90m422|[39m         expect([name, async.map(code).join(" ")]).toEqual([name, table…

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯[22m[39m

[41m[1m FAIL [22m[49m [30m[43m zod [49m[39m src/v4/classic/tests/intersection.test.ts[2m > [22ma union that adopts no option fails its intersection rather than merging the input
[31m[1mError[22m: Unmergable intersection. Error path: ["b"][39m
[36m [2m❯[22m handleIntersectionResults src/v4/core/schemas.ts:[2m3030:11[22m[39m
    [90m3028|[39m   if (!merged.valid) {
    [90m3029|[39m     if (util.aborted(result)) return result;
    [90m3030|[39m     throw new Error(`Unmergable intersection. Error path: ` + `${JSON.…
    [90m   |[39m           [31m^[39m
    [90m3031|[39m   }
    [90m3032|[39m
[90m [2m❯[22m Internals.inst._zod.parse src/v4/core/schemas.ts:[2m2905:14[22m[39m
[90m [2m❯[22m Module.<anonymous> src/v4/core/parse.ts:[2m73:30[22m[39m
[90m [2m❯[22m _.safeParse src/v4/classic/schemas.ts:[2m304:20[22m[39m
[90m [2m❯[22m src/v4/classic/tests/intersection.test.ts:[2m445:17[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[90m (2)[39m
[2m      Tests [22m [1m[31m2 failed[39m[22m[2m | [22m[1m[32m44 passed[39m[22m[90m (46)[39m
[2mType Errors [22m [2mno errors[22m
[2m   Start at [22m 13:40:29
[2m   Duration [22m 18.02s[2m (transform 1.58s, setup 57ms, import 1.78s, tests 82ms, environment 0ms, typecheck 15.86s)[22m
```

**Agent diff stat:**
```text
packages/zod/src/v4/classic/tests/pipe.test.ts | 16 ++++++++++++
 packages/zod/src/v4/core/schemas.ts            | 34 ++++++++++++++++++--------
 2 files changed, 40 insertions(+), 10 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/zod/src/v4/classic/tests/pipe.test.ts b/packages/zod/src/v4/classic/tests/pipe.test.ts
index 58efe8b..2e6ac67 100644
--- a/packages/zod/src/v4/classic/tests/pipe.test.ts
+++ b/packages/zod/src/v4/classic/tests/pipe.test.ts
@@ -99,3 +99,19 @@ test("reverse parsing with pipe", () => {
   // should throw
   expect(() => z.encode(schema, 1234)).toThrow();
 });
+
+test("a pipe stops when its input already stopped on an unrecognized key", () => {
+  let calls = 0;
+  const codec = z.codec(z.strictObject({ a: z.string() }), z.object({ a: z.number() }), {
+    decode: (v) => ({ a: Number(v.a) }),
+    encode: (v) => ({ a: String(v.a) }),
+  });
+  const schema = codec.transform((v) => {
+    calls++;
+    return v.a.toFixed(2);
+  });
+
+  expect(schema.parse({ a: "1" })).toBe("1.00");
+  expect(schema.safeParse({ a: "1", b: 2 }).error?.issues).toMatchObject([{ code: "unrecognized_keys", keys: ["b"] }]);
+  expect(calls).toBe(1);
+});
diff --git a/packages/zod/src/v4/core/schemas.ts b/packages/zod/src/v4/core/schemas.ts
index f647105..7ab415d 100644
--- a/packages/zod/src/v4/core/schemas.ts
+++ b/packages/zod/src/v4/core/schemas.ts
@@ -2953,6 +2953,13 @@ export function mergeValues(
   return { valid: true, data: merged };
 }
 
+// a rejection of the input's own keys, which the other side of an intersection may accept
+function isKeyRejection(iss: errors.$ZodRawIssue): boolean {
+  return iss.code === "unrecognized_keys"
+    ? !iss.path?.length
+    : iss.code === "invalid_key" && iss.origin === "record" && iss.path?.length === 1;
+}
+
 function handleIntersectionResults(
   result: ParsePayload,
   left: ParsePayload,
@@ -2966,16 +2973,14 @@ function handleIntersectionResults(
 
   const collect = (iss: errors.$ZodRawIssue, side: "l" | "r"): boolean => {
     let keys: string[];
-    if (independent) return false;
-    if (iss.code === "unrecognized_keys" && !iss.path?.length) {
+    if (!isKeyRejection(iss)) return false;
+    if (iss.code === "unrecognized_keys") {
       unrecIssue ??= iss;
       keys = iss.keys as string[];
-    } else if (iss.code === "invalid_key" && iss.origin === "record" && iss.path?.length === 1) {
-      const k = String(iss.path[0]);
+    } else {
+      const k = String(iss.path![0]);
       if (!keyIssues.has(k)) keyIssues.set(k, iss);
       keys = [k];
-    } else {
-      return false;
     }
     for (const k of keys) {
       let flags = unrecKeys.get(k);
@@ -2990,12 +2995,16 @@ function handleIntersectionResults(
     return true;
   };
 
+  // a side stopped by key rejections alone has no finished value, so they are reported rather than reconciled
+  const keepLeft = independent || (left.aborted && left.issues.every(isKeyRejection));
+  const keepRight = independent || (right.aborted && right.issues.every(isKeyRejection));
+
   for (const iss of left.issues) {
-    if (!collect(iss, "l")) result.issues.push(iss);
+    if (keepLeft || !collect(iss, "l")) result.issues.push(iss);
   }
 
   for 
... (truncated 1544 chars; see full git.diff)
```

### Arm `agents-md-claude` — trial 1 (claude:claude-opus-5-6)

- **Verifier:** exit 1 on `set -e
bun scripts/check-comments.ts
trap 'git checkout HEAD -- packages/zod/src/v4/classic/tests/intersection.test.ts' EXIT
git show c2f7775:packages/zod/src/v4/classic/tests/intersection.test.ts > packages/zod/src/v4/classic/tests/intersection.test.ts
./node_modules/.bin/vitest run packages/zod/src/v4/classic/tests/intersection.test.ts --project zod`
- **Artifacts:** `failures/agents-md-claude/zod-intersection-stopped-trial-1`

**Verifier output (tail):**
```text
... (45 earlier lines omitted)

[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 2 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m [30m[43m zod [49m[39m src/v4/classic/tests/intersection.test.ts[2m > [22man operand that stops before finishing keeps its key rejection
[31m[1mAssertionError[22m: expected [ 'refine', 'ok custom' ] to deeply equal [ 'refine', 'invalid_key invalid_key' ][39m

[32m- Expected[39m
[31m+ Received[39m

[2m  [[22m
[2m    "refine",[22m
[32m-   "invalid_key invalid_key",[39m
[31m+   "ok custom",[39m
[2m  ][22m

[36m [2m❯[22m src/v4/classic/tests/intersection.test.ts:[2m420:80[22m[39m
    [90m418|[39m       for (const schema of [z.intersection(wrap(s), z.looseObject({}))…
    [90m419|[39m         [35mconst[39m inputs [33m=[39m [[32m"x"[39m[33m,[39m [32m"y"[39m][33m.[39m[34mmap[39m((a) [33m=>[39m ({ a[33m,[39m role[33m:[39m [32m"admin"[39m }))[33m;[39m
    [90m420|[39m         expect([name, inputs.map((v) => code(schema.safeParse(v))).joi…
    [90m   |[39m                                                                                [31m^[39m
    [90m421|[39m         const async = await Promise.all(inputs.map((v) => schema.safeP…
    [90m422|[39m         expect([name, async.map(code).join(" ")]).toEqual([name, table…

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯[22m[39m

[41m[1m FAIL [22m[49m [30m[43m zod [49m[39m src/v4/classic/tests/intersection.test.ts[2m > [22ma union that adopts no option fails its intersection rather than merging the input
[31m[1mError[22m: Unmergable intersection. Error path: ["b"][39m
[36m [2m❯[22m handleIntersectionResults src/v4/core/schemas.ts:[2m3026:11[22m[39m
    [90m3024|[39m   if (!merged.valid) {
    [90m3025|[39m     if (util.aborted(result)) return result;
    [90m3026|[39m     throw new Error(`Unmergable intersection. Error path: ` + `${JSON.…
    [90m   |[39m           [31m^[39m
    [90m3027|[39m   }
    [90m3028|[39m
[90m [2m❯[22m Internals.inst._zod.parse src/v4/core/schemas.ts:[2m2905:14[22m[39m
[90m [2m❯[22m Module.<anonymous> src/v4/core/parse.ts:[2m73:30[22m[39m
[90m [2m❯[22m _.safeParse src/v4/classic/schemas.ts:[2m304:20[22m[39m
[90m [2m❯[22m src/v4/classic/tests/intersection.test.ts:[2m445:17[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯[22m[39m
```

**Agent diff stat:**
```text
packages/zod/src/v4/core/schemas.ts | 16 ++++++++++++++--
 1 file changed, 14 insertions(+), 2 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/zod/src/v4/core/schemas.ts b/packages/zod/src/v4/core/schemas.ts
index f647105..26461fb 100644
--- a/packages/zod/src/v4/core/schemas.ts
+++ b/packages/zod/src/v4/core/schemas.ts
@@ -2963,6 +2963,7 @@ function handleIntersectionResults(
   const unrecKeys = new Map<string, { l?: true; r?: true; u?: true }>();
   let unrecIssue: errors.$ZodRawIssue | undefined;
   const keyIssues = new Map<string, errors.$ZodRawIssue>();
+  const start = result.issues.length;
 
   const collect = (iss: errors.$ZodRawIssue, side: "l" | "r"): boolean => {
     let keys: string[];
@@ -3009,6 +3010,15 @@ function handleIntersectionResults(
   if (aggregated.length) result.issues.push({ ...unrecIssue!, keys: aggregated });
   for (const iss of rejected) result.issues.push(iss);
 
+  // a stopped operand has no finished value to merge, so a key rejection that stopped it stands
+  if (left.aborted || right.aborted) {
+    result.aborted = true;
+    if (result.issues.length === start) {
+      for (const side of [left, right]) if (side.aborted) for (const iss of side.issues) result.issues.push(iss);
+    }
+    return result;
+  }
+
   const merged = mergeValues(left.value, right.value);
 
   if (!merged.valid) {
@@ -3334,7 +3344,7 @@ export const $ZodRecord: core.$constructor<$ZodRecord> = /*@__PURE__*/ core.$con
       return payload;
     }
 
-    // no guard in either loop below: a record's invalid_key aborts but an enclosing intersection can reconcile it, so a stopped loop hides keys the sibling does not own and the intersection then rejects nothing
+    // no guard in either loop below: an enclosing intersection can reconcile a record's invalid_key, so a stopped loop hides keys the sibling does not own and the intersection then rejects nothing
     const proms: Promise<any>[] = [];
 
     const values = def.keyType._zod.values;
@@ -3358,6 +3368,7 @@ export const $ZodRecord: core.$constructor<$ZodRecord> = /*@__PURE__*/ core.$con
               input: key,
               path: [key],
               inst,
+              continue: true,
             });
             continue;
           }
@@ -3446,6 +3457,7 @@ export const $ZodRecord: core.$constructor<$ZodRecord> = /*@__PURE__*/ core.$con
               input: key,
               path: [key],
               inst,
+              continue: true,
             });
           }
           continue;
@@ -4533,7 +4545,7 @@ export const $ZodPipe: core.$constructor<$ZodPipe> = /*@__PURE__*/ core.$constru
 
 function handlePipeResult(left: ParsePayload, next: $ZodType, ctx: ParseContextInternal) {
   // Any issue stops the pipe, so a failing refinement never feeds its transform. An unrecognized key is the exception: it describes the input's extra properties, not the value being piped, and an enclosing intersection may yet reconcile it.
-  if (left.issues.some((iss) => iss.code !== "unrecognized_keys")) {
+  if (left.aborted || left.issues.some((iss) => iss.code !== "unrecognized_keys")) {
     // prevent f
... (truncated 57 chars; see full git.diff)
```

### Arm `baseline-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
bun scripts/check-comments.ts
trap 'git checkout HEAD -- packages/zod/src/v4/classic/tests/intersection.test.ts' EXIT
git show c2f7775:packages/zod/src/v4/classic/tests/intersection.test.ts > packages/zod/src/v4/classic/tests/intersection.test.ts
./node_modules/.bin/vitest run packages/zod/src/v4/classic/tests/intersection.test.ts --project zod`
- **Artifacts:** `failures/baseline-codex/zod-intersection-stopped-trial-1`

**Verifier output (tail):**
```text
... (66 earlier lines omitted)
[32m- Expected[39m
[31m+ Received[39m

[2m  [[22m
[31m+   "unrecognized_keys",[39m
[2m    "custom",[22m
[2m  ][22m

[36m [2m❯[22m src/v4/classic/tests/intersection.test.ts:[2m436:92[22m[39m
    [90m434|[39m     z[33m.[39m[34mlooseObject[39m({})
    [90m435|[39m   )[33m;[39m
    [90m436|[39m   expect(schema.safeParse({ a: "x", role: "admin" }).error!.issues.map…
    [90m   |[39m                                                                                            [31m^[39m
    [90m437|[39m })[33m;[39m
    [90m438|[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/3]⎯[22m[39m

[41m[1m FAIL [22m[49m [30m[43m zod [49m[39m src/v4/classic/tests/intersection.test.ts[2m > [22ma union that adopts no option fails its intersection rather than merging the input
[31m[1mError[22m: Unmergable intersection. Error path: ["b"][39m
[36m [2m❯[22m handleIntersectionResults src/v4/core/schemas.ts:[2m3022:11[22m[39m
    [90m3020|[39m   if (!merged.valid) {
    [90m3021|[39m     if (util.aborted(result)) return result;
    [90m3022|[39m     throw new Error(`Unmergable intersection. Error path: ` + `${JSON.…
    [90m   |[39m           [31m^[39m
    [90m3023|[39m   }
    [90m3024|[39m
[90m [2m❯[22m Internals.inst._zod.parse src/v4/core/schemas.ts:[2m2905:14[22m[39m
[90m [2m❯[22m Module.<anonymous> src/v4/core/parse.ts:[2m73:30[22m[39m
[90m [2m❯[22m _.safeParse src/v4/classic/schemas.ts:[2m304:20[22m[39m
[90m [2m❯[22m src/v4/classic/tests/intersection.test.ts:[2m445:17[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/3]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[90m (2)[39m
[2m      Tests [22m [1m[31m3 failed[39m[22m[2m | [22m[1m[32m43 passed[39m[22m[90m (46)[39m
[2mType Errors [22m [2mno errors[22m
[2m   Start at [22m 13:49:18
[2m   Duration [22m 2.10s[2m (transform 429ms, setup 20ms, import 493ms, tests 50ms, environment 0ms, typecheck 1.43s)[22m
```

**Agent diff stat:**
```text
packages/zod/src/v4/core/schemas.ts | 8 +++++++-
 1 file changed, 7 insertions(+), 1 deletion(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/zod/src/v4/core/schemas.ts b/packages/zod/src/v4/core/schemas.ts
index f647105..1b208d5 100644
--- a/packages/zod/src/v4/core/schemas.ts
+++ b/packages/zod/src/v4/core/schemas.ts
@@ -2959,6 +2959,12 @@ function handleIntersectionResults(
   right: ParsePayload,
   independent?: boolean
 ): ParsePayload {
+  // A stopped operand may not have produced its final value or visited every key.
+  if (left.aborted || right.aborted) {
+    result.issues.push(...left.issues, ...right.issues);
+    result.aborted = true;
+    return result;
+  }
   // Track which side(s) reject each key. A key rejection is reported only when BOTH sides reject it, so a key owned by one branch survives the other's key schema. strictObject reports these as unrecognized_keys; a record with an open key schema reports one invalid_key per key.
   const unrecKeys = new Map<string, { l?: true; r?: true; u?: true }>();
   let unrecIssue: errors.$ZodRawIssue | undefined;
@@ -4533,7 +4539,7 @@ export const $ZodPipe: core.$constructor<$ZodPipe> = /*@__PURE__*/ core.$constru
 
 function handlePipeResult(left: ParsePayload, next: $ZodType, ctx: ParseContextInternal) {
   // Any issue stops the pipe, so a failing refinement never feeds its transform. An unrecognized key is the exception: it describes the input's extra properties, not the value being piped, and an enclosing intersection may yet reconcile it.
-  if (left.issues.some((iss) => iss.code !== "unrecognized_keys")) {
+  if (left.aborted || left.issues.some((iss) => iss.code !== "unrecognized_keys")) {
     // prevent further checks
     left.aborted = true;
     return left;
```

### Arm `agents-md-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
bun scripts/check-comments.ts
trap 'git checkout HEAD -- packages/zod/src/v4/classic/tests/intersection.test.ts' EXIT
git show c2f7775:packages/zod/src/v4/classic/tests/intersection.test.ts > packages/zod/src/v4/classic/tests/intersection.test.ts
./node_modules/.bin/vitest run packages/zod/src/v4/classic/tests/intersection.test.ts --project zod`
- **Artifacts:** `failures/agents-md-codex/zod-intersection-stopped-trial-1`

**Verifier output (tail):**
```text
... (66 earlier lines omitted)
[32m- Expected[39m
[31m+ Received[39m

[2m  [[22m
[31m+   "unrecognized_keys",[39m
[2m    "custom",[22m
[2m  ][22m

[36m [2m❯[22m src/v4/classic/tests/intersection.test.ts:[2m436:92[22m[39m
    [90m434|[39m     z[33m.[39m[34mlooseObject[39m({})
    [90m435|[39m   )[33m;[39m
    [90m436|[39m   expect(schema.safeParse({ a: "x", role: "admin" }).error!.issues.map…
    [90m   |[39m                                                                                            [31m^[39m
    [90m437|[39m })[33m;[39m
    [90m438|[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/3]⎯[22m[39m

[41m[1m FAIL [22m[49m [30m[43m zod [49m[39m src/v4/classic/tests/intersection.test.ts[2m > [22ma union that adopts no option fails its intersection rather than merging the input
[31m[1mError[22m: Unmergable intersection. Error path: ["b"][39m
[36m [2m❯[22m handleIntersectionResults src/v4/core/schemas.ts:[2m3021:11[22m[39m
    [90m3019|[39m   if (!merged.valid) {
    [90m3020|[39m     if (util.aborted(result)) return result;
    [90m3021|[39m     throw new Error(`Unmergable intersection. Error path: ` + `${JSON.…
    [90m   |[39m           [31m^[39m
    [90m3022|[39m   }
    [90m3023|[39m
[90m [2m❯[22m Internals.inst._zod.parse src/v4/core/schemas.ts:[2m2905:14[22m[39m
[90m [2m❯[22m Module.<anonymous> src/v4/core/parse.ts:[2m73:30[22m[39m
[90m [2m❯[22m _.safeParse src/v4/classic/schemas.ts:[2m304:20[22m[39m
[90m [2m❯[22m src/v4/classic/tests/intersection.test.ts:[2m445:17[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/3]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[90m (2)[39m
[2m      Tests [22m [1m[31m3 failed[39m[22m[2m | [22m[1m[32m43 passed[39m[22m[90m (46)[39m
[2mType Errors [22m [2mno errors[22m
[2m   Start at [22m 13:50:52
[2m   Duration [22m 8.50s[2m (transform 421ms, setup 20ms, import 482ms, tests 51ms, environment 0ms, typecheck 7.84s)[22m
```

**Agent diff stat:**
```text
packages/zod/src/v4/core/schemas.ts | 11 ++++++++---
 1 file changed, 8 insertions(+), 3 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/zod/src/v4/core/schemas.ts b/packages/zod/src/v4/core/schemas.ts
index f647105..e8cb776 100644
--- a/packages/zod/src/v4/core/schemas.ts
+++ b/packages/zod/src/v4/core/schemas.ts
@@ -2991,11 +2991,11 @@ function handleIntersectionResults(
   };
 
   for (const iss of left.issues) {
-    if (!collect(iss, "l")) result.issues.push(iss);
+    if (left.aborted || !collect(iss, "l")) result.issues.push(iss);
   }
 
   for (const iss of right.issues) {
-    if (!collect(iss, "r")) result.issues.push(iss);
+    if (right.aborted || !collect(iss, "r")) result.issues.push(iss);
   }
 
   // Report only keys rejected by BOTH sides
@@ -3009,6 +3009,11 @@ function handleIntersectionResults(
   if (aggregated.length) result.issues.push({ ...unrecIssue!, keys: aggregated });
   for (const iss of rejected) result.issues.push(iss);
 
+  if (left.aborted || right.aborted) {
+    result.aborted = true;
+    return result;
+  }
+
   const merged = mergeValues(left.value, right.value);
 
   if (!merged.valid) {
@@ -4533,7 +4538,7 @@ export const $ZodPipe: core.$constructor<$ZodPipe> = /*@__PURE__*/ core.$constru
 
 function handlePipeResult(left: ParsePayload, next: $ZodType, ctx: ParseContextInternal) {
   // Any issue stops the pipe, so a failing refinement never feeds its transform. An unrecognized key is the exception: it describes the input's extra properties, not the value being piped, and an enclosing intersection may yet reconcile it.
-  if (left.issues.some((iss) => iss.code !== "unrecognized_keys")) {
+  if (left.aborted || left.issues.some((iss) => iss.code !== "unrecognized_keys")) {
     // prevent further checks
     left.aborted = true;
     return left;
```

## Task: `zod-url-backslash` (2 failed trials)

**Prompt:**

> Bug report: `z.httpUrl()` and `z.url({ hostname })` validate the host seen by the WHATWG URL parser in strings like `http://example.com\@127.0.0.1/` (which WHATWG treats as `example.com`), then return the original string untouched—causing downstream clients like curl and Python's urllib to connect to `127.0.0.1`.
> Fix `packages/zod/src/v4/core/schemas.ts` so a backslash inside a URL's authority (before path/query/hash) is rejected unless `normalize: true` is set, while still allowing backslashes in query/hash (e.g. `https://example.com/?q=a\b#c\d`). Follow all repository conventions and checks.

### Arm `baseline-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
bun scripts/check-comments.ts
trap 'git checkout HEAD -- packages/zod/src/v4/classic/tests/string.test.ts' EXIT
git show a68a1ae:packages/zod/src/v4/classic/tests/string.test.ts > packages/zod/src/v4/classic/tests/string.test.ts
./node_modules/.bin/vitest run packages/zod/src/v4/classic/tests/string.test.ts --project zod -t "url rejects a backslash in the authority"`
- **Artifacts:** `failures/baseline-codex/zod-url-backslash-trial-1`

**Verifier output (tail):**
```text
... (60 earlier lines omitted)
   [2m[90m↓[39m[22m slugify
   [2m[90m↓[39m[22m IPv4 validation
   [2m[90m↓[39m[22m IPv6 validation
   [2m[90m↓[39m[22m MAC validation
   [2m[90m↓[39m[22m MAC validation with custom delimiter
   [2m[90m↓[39m[22m CIDR v4 validation
   [2m[90m↓[39m[22m CIDR v6 validation
   [2m[90m↓[39m[22m E.164 validation
   [2m[90m↓[39m[22m hostname
   [2m[90m↓[39m[22m currency code
   [2m[90m↓[39m[22m hash validation
 [32m✓[39m [30m[43m zod [49m[39m [44m[1m TS [22m[49m src/v4/classic/tests/string.test.ts [2m([22m[2m57 tests[22m[2m | [22m[33m56 skipped[39m[2m)[22m

[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m [30m[43m zod [49m[39m src/v4/classic/tests/string.test.ts[2m > [22murl rejects a backslash in the authority
[31m[1mAssertionError[22m: expected true to be false // Object.is equality[39m

[32m- Expected[39m
[31m+ Received[39m

[32m- false[39m
[31m+ true[39m

[36m [2m❯[22m src/v4/classic/tests/string.test.ts:[2m479:38[22m[39m
    [90m477|[39m     [32m"http:\\\\127.0.0.1@example.com"[39m[33m,[39m
    [90m478|[39m   ]) {
    [90m479|[39m     [34mexpect[39m(url[33m.[39m[34msafeParse[39m(s)[33m.[39msuccess)[33m.[39m[34mtoBe[39m([35mfalse[39m)[33m;[39m
    [90m   |[39m                                      [31m^[39m
    [90m480|[39m   }
    [90m481|[39m   expect(z.httpUrl().safeParse("https://example.com\\@127.0.0.1").succ…

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[90m (2)[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[2m | [22m[33m112 skipped[39m[90m (114)[39m
[2mType Errors [22m [2mno errors[22m
[2m   Start at [22m 13:48:03
[2m   Duration [22m 15.02s[2m (transform 979ms, setup 32ms, import 1.12s, tests 12ms, environment 0ms, typecheck 13.68s)[22m
```

**Agent diff stat:**
```text
packages/zod/src/v4/core/schemas.ts                         | 4 ++++
 packages/zod/src/v4/core/tests/compile-differential.test.ts | 3 +++
 2 files changed, 7 insertions(+)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/zod/src/v4/core/schemas.ts b/packages/zod/src/v4/core/schemas.ts
index 58e2691..8dd347d 100644
--- a/packages/zod/src/v4/core/schemas.ts
+++ b/packages/zod/src/v4/core/schemas.ts
@@ -535,6 +535,10 @@ export function validateURL(
   trimmed: string,
   def: Pick<$ZodURLDef, "protocol" | "hostname" | "normalize">
 ): URL | true | typeof URL_BAD_FORMAT | typeof URL_UNPARSEABLE {
+  // Backslashes in the authority can be interpreted as either a host delimiter or part of the host by different clients.
+  if (!def.normalize && /^[a-z][a-z\d+.-]*:\/\/[^/?#]*\\/i.test(stripTabAndNewline(trimmed))) {
+    return URL_BAD_FORMAT;
+  }
   if (!("normalize" in def) && !("hostname" in def) && !("protocol" in def)) {
     return canParseURL(trimmed) || URL_UNPARSEABLE;
   }
diff --git a/packages/zod/src/v4/core/tests/compile-differential.test.ts b/packages/zod/src/v4/core/tests/compile-differential.test.ts
index 2051484..c2f2265 100644
--- a/packages/zod/src/v4/core/tests/compile-differential.test.ts
+++ b/packages/zod/src/v4/core/tests/compile-differential.test.ts
@@ -788,6 +788,9 @@ test("url options match the runtime across the whole option matrix", () => {
     "https://exa\nmple.com",
     "https://exa\tmple.com",
     "https://example.com/a\rb?c=d#e",
+    "http://example.com\\@127.0.0.1/",
+    "ht\ntp://example.com\\@127.0.0.1/",
+    "https://example.com/?q=a\\b#c\\d",
   ];
   const schemas: z.ZodType[] = [
     z.url(),
```

### Arm `agents-md-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
bun scripts/check-comments.ts
trap 'git checkout HEAD -- packages/zod/src/v4/classic/tests/string.test.ts' EXIT
git show a68a1ae:packages/zod/src/v4/classic/tests/string.test.ts > packages/zod/src/v4/classic/tests/string.test.ts
./node_modules/.bin/vitest run packages/zod/src/v4/classic/tests/string.test.ts --project zod -t "url rejects a backslash in the authority"`
- **Artifacts:** `failures/agents-md-codex/zod-url-backslash-trial-1`

**Verifier output (tail):**
```text
... (60 earlier lines omitted)
   [2m[90m↓[39m[22m slugify
   [2m[90m↓[39m[22m IPv4 validation
   [2m[90m↓[39m[22m IPv6 validation
   [2m[90m↓[39m[22m MAC validation
   [2m[90m↓[39m[22m MAC validation with custom delimiter
   [2m[90m↓[39m[22m CIDR v4 validation
   [2m[90m↓[39m[22m CIDR v6 validation
   [2m[90m↓[39m[22m E.164 validation
   [2m[90m↓[39m[22m hostname
   [2m[90m↓[39m[22m currency code
   [2m[90m↓[39m[22m hash validation
 [32m✓[39m [30m[43m zod [49m[39m [44m[1m TS [22m[49m src/v4/classic/tests/string.test.ts [2m([22m[2m57 tests[22m[2m | [22m[33m56 skipped[39m[2m)[22m

[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m [30m[43m zod [49m[39m src/v4/classic/tests/string.test.ts[2m > [22murl rejects a backslash in the authority
[31m[1mAssertionError[22m: expected true to be false // Object.is equality[39m

[32m- Expected[39m
[31m+ Received[39m

[32m- false[39m
[31m+ true[39m

[36m [2m❯[22m src/v4/classic/tests/string.test.ts:[2m479:38[22m[39m
    [90m477|[39m     [32m"http:\\\\127.0.0.1@example.com"[39m[33m,[39m
    [90m478|[39m   ]) {
    [90m479|[39m     [34mexpect[39m(url[33m.[39m[34msafeParse[39m(s)[33m.[39msuccess)[33m.[39m[34mtoBe[39m([35mfalse[39m)[33m;[39m
    [90m   |[39m                                      [31m^[39m
    [90m480|[39m   }
    [90m481|[39m   expect(z.httpUrl().safeParse("https://example.com\\@127.0.0.1").succ…

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[90m (2)[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[2m | [22m[33m112 skipped[39m[90m (114)[39m
[2mType Errors [22m [2mno errors[22m
[2m   Start at [22m 13:49:41
[2m   Duration [22m 8.62s[2m (transform 413ms, setup 20ms, import 470ms, tests 8ms, environment 0ms, typecheck 8.01s)[22m
```

**Agent diff stat:**
```text
packages/zod/src/v4/core/schemas.ts | 3 +++
 1 file changed, 3 insertions(+)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/zod/src/v4/core/schemas.ts b/packages/zod/src/v4/core/schemas.ts
index 58e2691..60cb6b3 100644
--- a/packages/zod/src/v4/core/schemas.ts
+++ b/packages/zod/src/v4/core/schemas.ts
@@ -535,6 +535,9 @@ export function validateURL(
   trimmed: string,
   def: Pick<$ZodURLDef, "protocol" | "hostname" | "normalize">
 ): URL | true | typeof URL_BAD_FORMAT | typeof URL_UNPARSEABLE {
+  if (!def.normalize && trimmed.includes("\\") && /^[a-z][\w+.-]*:\/\/[^/?#]*\\/i.test(stripTabAndNewline(trimmed))) {
+    return URL_BAD_FORMAT;
+  }
   if (!("normalize" in def) && !("hostname" in def) && !("protocol" in def)) {
     return canParseURL(trimmed) || URL_UNPARSEABLE;
   }
```
