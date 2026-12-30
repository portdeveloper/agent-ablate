# Holes Digest — `real-mcp-typescript-sdk` (20261230-133229-run-itjj)

Deterministic failure harvest: **12** failed trial(s) out of **20** total.

## Task: `mcp-uri-template-multi` (4 failed trials)

**Prompt:**

> Bug report: `UriTemplate.match()` in `packages/core-internal/src/shared/uriTemplate.ts` does not extract all variables from multi-variable simple expressions such as `{a,b,c}`, `{a,b}/{c}`, `{a,b}{?q}`, `{a,b},{c*}` (including partial/empty values like `x,y` or `x,` while rejecting `,y`, `x,y,z` for `{a,b}`, or `x/y`). Also, when expanding `{a,b}` (simple unexploded multi-variable expressions), commas inside variable values must be percent-encoded (`%2C`) so round-trip `match()` splits variables unambiguously.
> Fix `packages/core-internal/src/shared/uriTemplate.ts` while keeping all existing URI template tests passing.

### Arm `baseline-claude` — trial 1 (claude:claude-opus-5-6)

- **Verifier:** exit 1 on `set -e
trap 'git checkout HEAD -- packages/core-internal/test/shared/uriTemplate.test.ts' EXIT
git show 5b47fd0:packages/core-internal/test/shared/uriTemplate.test.ts > packages/core-internal/test/shared/uriTemplate.test.ts
(cd packages/core-internal && ../../node_modules/.bin/vitest run test/shared/uriTemplate.test.ts)`
- **Artifacts:** `failures/baseline-claude/mcp-uri-template-multi-trial-1`

**Verifier output (tail):**
```text
... (57 earlier lines omitted)
       [32m✓[39m should handle overlapping variable names[32m 0[2mms[22m[39m
       [32m✓[39m should handle empty segments[32m 0[2mms[22m[39m
       [32m✓[39m should handle maximum template expression limit[32m 10[2mms[22m[39m
       [32m✓[39m should handle maximum variable name length[32m 0[2mms[22m[39m
       [32m✓[39m should not be vulnerable to ReDoS with exploded path patterns[32m 0[2mms[22m[39m
       [32m✓[39m should not be vulnerable to ReDoS with exploded simple patterns[32m 0[2mms[22m[39m

[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m test/shared/uriTemplate.test.ts[2m > [22mUriTemplate[2m > [22mmatching[2m > [22mshould match multi-variable {a,b},{c*} against x,y,z as {"a":"x","c":["y","z"]}
[31m[1mAssertionError[22m: expected { a: 'x', b: 'y', c: 'z' } to strictly equal { a: 'x', c: [ 'y', 'z' ] }[39m

[32m- Expected[39m
[31m+ Received[39m

[2m  {[22m
[2m    "a": "x",[22m
[32m-   "c": [[39m
[32m-     "y",[39m
[32m-     "z",[39m
[32m-   ],[39m
[31m+   "b": "y",[39m
[31m+   "c": "z",[39m
[2m  }[22m

[36m [2m❯[22m test/shared/uriTemplate.test.ts:[2m139:58[22m[39m
    [90m137|[39m             [[32m'{a*,b}'[39m[33m,[39m [32m'x,y,z'[39m[33m,[39m { a[33m:[39m [[32m'x'[39m[33m,[39m [32m'y'[39m[33m,[39m [32m'z'[39m] }]
    [90m138|[39m         ])('should match multi-variable %s against %s as %j', (templat…
    [90m139|[39m             expect(new UriTemplate(template).match(uri)).toStrictEqual…
    [90m   |[39m                                                          [31m^[39m
    [90m140|[39m         })[33m;[39m
    [90m141|[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m54 passed[39m[22m[90m (55)[39m
[2m   Start at [22m 13:34:36
[2m   Duration [22m 482ms[2m (transform 93ms, setup 0ms, import 113ms, tests 68ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
.changeset/uri-template-multi-variable.md        |  6 ++++
 packages/core-internal/src/shared/uriTemplate.ts | 39 ++++++++++++++++--------
 2 files changed, 33 insertions(+), 12 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/uri-template-multi-variable.md b/.changeset/uri-template-multi-variable.md
new file mode 100644
index 0000000..e3214a6
--- /dev/null
+++ b/.changeset/uri-template-multi-variable.md
@@ -0,0 +1,6 @@
+---
+'@modelcontextprotocol/client': patch
+'@modelcontextprotocol/server': patch
+---
+
+`UriTemplate.match()` now extracts every variable from multi-variable simple expressions such as `{a,b}`. `UriTemplate.expand()` percent-encodes values in those expressions, so a comma inside a value is no longer mistaken for a separator.
diff --git a/packages/core-internal/src/shared/uriTemplate.ts b/packages/core-internal/src/shared/uriTemplate.ts
index 350a1dd..7874e42 100644
--- a/packages/core-internal/src/shared/uriTemplate.ts
+++ b/packages/core-internal/src/shared/uriTemplate.ts
@@ -138,7 +138,10 @@ export class UriTemplate {
         if (part.names.length > 1) {
             const values = part.names.map(name => variables[name]).filter(v => v !== undefined);
             if (values.length === 0) return '';
-            return values.map(v => (Array.isArray(v) ? v[0] : v)).join(',');
+            const items = values.map(v => (Array.isArray(v) ? v[0] : v) ?? '');
+            // Commas inside a value must be encoded so that match() can tell them apart from the separators.
+            const encodeItems = part.operator === '' && !part.exploded;
+            return items.map(item => (encodeItems ? this.encodeValue(item, part.operator) : item)).join(',');
         }
 
         const value = variables[part.name];
@@ -207,8 +210,8 @@ export class UriTemplate {
         operator: string;
         names: string[];
         exploded: boolean;
-    }): Array<{ pattern: string; name: string }> {
-        const patterns: Array<{ pattern: string; name: string }> = [];
+    }): Array<{ pattern: string; names: string[] }> {
+        const patterns: Array<{ pattern: string; names: string[] }> = [];
 
         // Validate variable name length for matching
         for (const name of part.names) {
@@ -221,14 +224,20 @@ export class UriTemplate {
                 const prefix = i === 0 ? '\\' + part.operator : '&';
                 patterns.push({
                     pattern: prefix + this.escapeRegExp(name) + '=([^&]+)',
-                    name
+                    names: [name]
                 });
             }
             return patterns;
         }
 
+        if (part.operator === '' && !part.exploded && part.names.length > 1) {
+            // Capture the whole comma-separated list; match() assigns its items to the names in order.
+            // expand() omits undefined variables, so the list may be shorter than the list of names.
+            patterns.push({ pattern: `([^/,]+(?:,[^/,]*){0,${part.names.length - 1}})`, names: part.names });
+            return patterns;
+        }
+
         let pattern: string;
-        const name = part.name;
 
         switch (part.operator) {
             case '': {
@@ -253,14 +262,14 @@ export class U
... (truncated 1944 chars; see full git.diff)
```

### Arm `claude-md-claude` — trial 1 (claude:claude-opus-5-6)

- **Verifier:** exit 1 on `set -e
trap 'git checkout HEAD -- packages/core-internal/test/shared/uriTemplate.test.ts' EXIT
git show 5b47fd0:packages/core-internal/test/shared/uriTemplate.test.ts > packages/core-internal/test/shared/uriTemplate.test.ts
(cd packages/core-internal && ../../node_modules/.bin/vitest run test/shared/uriTemplate.test.ts)`
- **Artifacts:** `failures/claude-md-claude/mcp-uri-template-multi-trial-1`

**Verifier output (tail):**
```text
... (57 earlier lines omitted)
       [32m✓[39m should handle overlapping variable names[32m 0[2mms[22m[39m
       [32m✓[39m should handle empty segments[32m 0[2mms[22m[39m
       [32m✓[39m should handle maximum template expression limit[32m 5[2mms[22m[39m
       [32m✓[39m should handle maximum variable name length[32m 0[2mms[22m[39m
       [32m✓[39m should not be vulnerable to ReDoS with exploded path patterns[32m 0[2mms[22m[39m
       [32m✓[39m should not be vulnerable to ReDoS with exploded simple patterns[32m 0[2mms[22m[39m

[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m test/shared/uriTemplate.test.ts[2m > [22mUriTemplate[2m > [22mmatching[2m > [22mshould match multi-variable {a,b},{c*} against x,y,z as {"a":"x","c":["y","z"]}
[31m[1mAssertionError[22m: expected { a: 'x', b: 'y', c: 'z' } to strictly equal { a: 'x', c: [ 'y', 'z' ] }[39m

[32m- Expected[39m
[31m+ Received[39m

[2m  {[22m
[2m    "a": "x",[22m
[32m-   "c": [[39m
[32m-     "y",[39m
[32m-     "z",[39m
[32m-   ],[39m
[31m+   "b": "y",[39m
[31m+   "c": "z",[39m
[2m  }[22m

[36m [2m❯[22m test/shared/uriTemplate.test.ts:[2m139:58[22m[39m
    [90m137|[39m             [[32m'{a*,b}'[39m[33m,[39m [32m'x,y,z'[39m[33m,[39m { a[33m:[39m [[32m'x'[39m[33m,[39m [32m'y'[39m[33m,[39m [32m'z'[39m] }]
    [90m138|[39m         ])('should match multi-variable %s against %s as %j', (templat…
    [90m139|[39m             expect(new UriTemplate(template).match(uri)).toStrictEqual…
    [90m   |[39m                                                          [31m^[39m
    [90m140|[39m         })[33m;[39m
    [90m141|[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m54 passed[39m[22m[90m (55)[39m
[2m   Start at [22m 13:39:12
[2m   Duration [22m 216ms[2m (transform 37ms, setup 0ms, import 46ms, tests 29ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
.changeset/uri-template-multi-variable.md        |  9 ++++++
 packages/core-internal/src/shared/uriTemplate.ts | 35 ++++++++++++++++--------
 test/e2e/requirements.ts                         |  5 ++++
 test/e2e/scenarios/resources.test.ts             | 15 ++++++++++
 4 files changed, 53 insertions(+), 11 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/uri-template-multi-variable.md b/.changeset/uri-template-multi-variable.md
new file mode 100644
index 0000000..da53753
--- /dev/null
+++ b/.changeset/uri-template-multi-variable.md
@@ -0,0 +1,9 @@
+---
+'@modelcontextprotocol/core-internal': patch
+'@modelcontextprotocol/client': patch
+'@modelcontextprotocol/server': patch
+---
+
+`UriTemplate.match()` now extracts every variable of a simple expression such as `{x,y}`. Before, `1024,768` did not match, so `resources/read` answered "Resource not found". Trailing variables missing from the URI are left out of the result.
+
+`UriTemplate.expand()` now percent-encodes the values of such an expression, as RFC 6570 requires and `{x}` already did. This changes its output for values with reserved characters: `a,b` becomes `a%2Cb` and `a/b` becomes `a%2Fb`, and values you already encoded yourself are encoded twice. `match()` returns values still encoded.
diff --git a/packages/core-internal/src/shared/uriTemplate.ts b/packages/core-internal/src/shared/uriTemplate.ts
index 350a1dd..9ad4094 100644
--- a/packages/core-internal/src/shared/uriTemplate.ts
+++ b/packages/core-internal/src/shared/uriTemplate.ts
@@ -138,7 +138,9 @@ export class UriTemplate {
         if (part.names.length > 1) {
             const values = part.names.map(name => variables[name]).filter(v => v !== undefined);
             if (values.length === 0) return '';
-            return values.map(v => (Array.isArray(v) ? v[0] : v)).join(',');
+            const firstValues = values.map(v => (Array.isArray(v) ? (v[0] ?? '') : v));
+            const shouldEncode = part.operator === '' && !part.exploded;
+            return firstValues.map(v => (shouldEncode ? this.encodeValue(v, part.operator) : v)).join(',');
         }
 
         const value = variables[part.name];
@@ -207,8 +209,8 @@ export class UriTemplate {
         operator: string;
         names: string[];
         exploded: boolean;
-    }): Array<{ pattern: string; name: string }> {
-        const patterns: Array<{ pattern: string; name: string }> = [];
+    }): Array<{ pattern: string; names: string[] }> {
+        const patterns: Array<{ pattern: string; names: string[] }> = [];
 
         // Validate variable name length for matching
         for (const name of part.names) {
@@ -221,12 +223,17 @@ export class UriTemplate {
                 const prefix = i === 0 ? '\\' + part.operator : '&';
                 patterns.push({
                     pattern: prefix + this.escapeRegExp(name) + '=([^&]+)',
-                    name
+                    names: [name]
                 });
             }
             return patterns;
         }
 
+        if (part.operator === '' && !part.exploded && part.names.length > 1) {
+            // One capture for the whole list, split in match(); trailing variables may be absent.
+            return [{ pattern: `([^/,]+(?:,[^/,]*){0,${part.names.length - 1}})`, names: part.names }];
+        }
+
         let pattern: str
... (truncated 4094 chars; see full git.diff)
```

### Arm `baseline-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'git checkout HEAD -- packages/core-internal/test/shared/uriTemplate.test.ts' EXIT
git show 5b47fd0:packages/core-internal/test/shared/uriTemplate.test.ts > packages/core-internal/test/shared/uriTemplate.test.ts
(cd packages/core-internal && ../../node_modules/.bin/vitest run test/shared/uriTemplate.test.ts)`
- **Artifacts:** `failures/baseline-codex/mcp-uri-template-multi-trial-1`

**Verifier output (tail):**
```text
... (57 earlier lines omitted)
       [32m✓[39m should handle overlapping variable names[32m 0[2mms[22m[39m
       [32m✓[39m should handle empty segments[32m 0[2mms[22m[39m
       [32m✓[39m should handle maximum template expression limit[32m 5[2mms[22m[39m
       [32m✓[39m should handle maximum variable name length[32m 0[2mms[22m[39m
       [32m✓[39m should not be vulnerable to ReDoS with exploded path patterns[32m 0[2mms[22m[39m
       [32m✓[39m should not be vulnerable to ReDoS with exploded simple patterns[32m 0[2mms[22m[39m

[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m test/shared/uriTemplate.test.ts[2m > [22mUriTemplate[2m > [22mmatching[2m > [22mshould match multi-variable {a,b},{c*} against x,y,z as {"a":"x","c":["y","z"]}
[31m[1mAssertionError[22m: expected { a: 'x', b: 'y', c: 'z' } to strictly equal { a: 'x', c: [ 'y', 'z' ] }[39m

[32m- Expected[39m
[31m+ Received[39m

[2m  {[22m
[2m    "a": "x",[22m
[32m-   "c": [[39m
[32m-     "y",[39m
[32m-     "z",[39m
[32m-   ],[39m
[31m+   "b": "y",[39m
[31m+   "c": "z",[39m
[2m  }[22m

[36m [2m❯[22m test/shared/uriTemplate.test.ts:[2m139:58[22m[39m
    [90m137|[39m             [[32m'{a*,b}'[39m[33m,[39m [32m'x,y,z'[39m[33m,[39m { a[33m:[39m [[32m'x'[39m[33m,[39m [32m'y'[39m[33m,[39m [32m'z'[39m] }]
    [90m138|[39m         ])('should match multi-variable %s against %s as %j', (templat…
    [90m139|[39m             expect(new UriTemplate(template).match(uri)).toStrictEqual…
    [90m   |[39m                                                          [31m^[39m
    [90m140|[39m         })[33m;[39m
    [90m141|[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m54 passed[39m[22m[90m (55)[39m
[2m   Start at [22m 13:41:50
[2m   Duration [22m 186ms[2m (transform 38ms, setup 0ms, import 46ms, tests 30ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
packages/core-internal/src/shared/uriTemplate.ts | 17 +++++++++++++++--
 1 file changed, 15 insertions(+), 2 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/core-internal/src/shared/uriTemplate.ts b/packages/core-internal/src/shared/uriTemplate.ts
index 350a1dd..9044833 100644
--- a/packages/core-internal/src/shared/uriTemplate.ts
+++ b/packages/core-internal/src/shared/uriTemplate.ts
@@ -138,7 +138,12 @@ export class UriTemplate {
         if (part.names.length > 1) {
             const values = part.names.map(name => variables[name]).filter(v => v !== undefined);
             if (values.length === 0) return '';
-            return values.map(v => (Array.isArray(v) ? v[0] : v)).join(',');
+            return values
+                .map(v => {
+                    const value = Array.isArray(v) ? v[0] : v;
+                    return part.operator === '' && !part.exploded && value !== undefined ? this.encodeValue(value, part.operator) : value;
+                })
+                .join(',');
         }
 
         const value = variables[part.name];
@@ -227,6 +232,13 @@ export class UriTemplate {
             return patterns;
         }
 
+        if (part.operator === '' && part.names.length > 1 && !part.exploded) {
+            for (const [index, name] of part.names.entries()) {
+                patterns.push({ pattern: index === 0 ? '([^/,?]+)' : '(?:,([^/,?]*))?', name });
+            }
+            return patterns;
+        }
+
         let pattern: string;
         const name = part.name;
 
@@ -286,7 +298,8 @@ export class UriTemplate {
         const result: Variables = {};
         for (const [i, name_] of names.entries()) {
             const { name, exploded } = name_!;
-            const value = match[i + 1]!;
+            const value = match[i + 1];
+            if (value === undefined) continue;
             const cleanName = name.replace('*', '');
 
             result[cleanName] = exploded && value.includes(',') ? value.split(',') : value;
```

### Arm `claude-md-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'git checkout HEAD -- packages/core-internal/test/shared/uriTemplate.test.ts' EXIT
git show 5b47fd0:packages/core-internal/test/shared/uriTemplate.test.ts > packages/core-internal/test/shared/uriTemplate.test.ts
(cd packages/core-internal && ../../node_modules/.bin/vitest run test/shared/uriTemplate.test.ts)`
- **Artifacts:** `failures/claude-md-codex/mcp-uri-template-multi-trial-1`

**Verifier output (tail):**
```text
... (57 earlier lines omitted)
       [32m✓[39m should handle overlapping variable names[32m 0[2mms[22m[39m
       [32m✓[39m should handle empty segments[32m 0[2mms[22m[39m
       [32m✓[39m should handle maximum template expression limit[32m 7[2mms[22m[39m
       [32m✓[39m should handle maximum variable name length[32m 0[2mms[22m[39m
       [32m✓[39m should not be vulnerable to ReDoS with exploded path patterns[32m 0[2mms[22m[39m
       [32m✓[39m should not be vulnerable to ReDoS with exploded simple patterns[32m 0[2mms[22m[39m

[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m test/shared/uriTemplate.test.ts[2m > [22mUriTemplate[2m > [22mmatching[2m > [22mshould match multi-variable {a,b},{c*} against x,y,z as {"a":"x","c":["y","z"]}
[31m[1mAssertionError[22m: expected { a: 'x', b: 'y', c: 'z' } to strictly equal { a: 'x', c: [ 'y', 'z' ] }[39m

[32m- Expected[39m
[31m+ Received[39m

[2m  {[22m
[2m    "a": "x",[22m
[32m-   "c": [[39m
[32m-     "y",[39m
[32m-     "z",[39m
[32m-   ],[39m
[31m+   "b": "y",[39m
[31m+   "c": "z",[39m
[2m  }[22m

[36m [2m❯[22m test/shared/uriTemplate.test.ts:[2m139:58[22m[39m
    [90m137|[39m             [[32m'{a*,b}'[39m[33m,[39m [32m'x,y,z'[39m[33m,[39m { a[33m:[39m [[32m'x'[39m[33m,[39m [32m'y'[39m[33m,[39m [32m'z'[39m] }]
    [90m138|[39m         ])('should match multi-variable %s against %s as %j', (templat…
    [90m139|[39m             expect(new UriTemplate(template).match(uri)).toStrictEqual…
    [90m   |[39m                                                          [31m^[39m
    [90m140|[39m         })[33m;[39m
    [90m141|[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m54 passed[39m[22m[90m (55)[39m
[2m   Start at [22m 13:43:23
[2m   Duration [22m 233ms[2m (transform 45ms, setup 0ms, import 56ms, tests 40ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
packages/core-internal/src/shared/uriTemplate.ts | 17 +++++++++++++++--
 1 file changed, 15 insertions(+), 2 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/core-internal/src/shared/uriTemplate.ts b/packages/core-internal/src/shared/uriTemplate.ts
index 350a1dd..624e6eb 100644
--- a/packages/core-internal/src/shared/uriTemplate.ts
+++ b/packages/core-internal/src/shared/uriTemplate.ts
@@ -138,7 +138,12 @@ export class UriTemplate {
         if (part.names.length > 1) {
             const values = part.names.map(name => variables[name]).filter(v => v !== undefined);
             if (values.length === 0) return '';
-            return values.map(v => (Array.isArray(v) ? v[0] : v)).join(',');
+            return values
+                .map(v => {
+                    const value = Array.isArray(v) ? v[0] : v;
+                    return part.operator === '' && !part.exploded && value !== undefined ? this.encodeValue(value, '') : value;
+                })
+                .join(',');
         }
 
         const value = variables[part.name];
@@ -227,6 +232,13 @@ export class UriTemplate {
             return patterns;
         }
 
+        if (part.operator === '' && part.names.length > 1 && !part.exploded) {
+            return part.names.map((name, i) => ({
+                pattern: i === 0 ? '([^/,]+)' : '(?:,([^/,]*))?',
+                name
+            }));
+        }
+
         let pattern: string;
         const name = part.name;
 
@@ -286,7 +298,8 @@ export class UriTemplate {
         const result: Variables = {};
         for (const [i, name_] of names.entries()) {
             const { name, exploded } = name_!;
-            const value = match[i + 1]!;
+            const value = match[i + 1];
+            if (value === undefined) continue;
             const cleanName = name.replace('*', '');
 
             result[cleanName] = exploded && value.includes(',') ? value.split(',') : value;
```

## Task: `mcp-elicitation-own-fields` (4 failed trials)

**Prompt:**

> Bug report: `applyElicitationDefaults` in `packages/client/src/client/client.ts` recurses into nested objects whenever `obj[key] !== undefined`, which matches inherited prototype properties (such as `toString` or `constructor`) on plain objects instead of only own fields of `content`.
> Fix `packages/client/src/client/client.ts` so nested elicitation defaults are only applied to own properties of the content object.

### Arm `baseline-claude` — trial 1 (claude:claude-opus-5-6)

- **Verifier:** exit 1 on `set -e
trap 'rm -f packages/client/test/client/elicitationDefaults.test.ts' EXIT
git show 877ff16:packages/client/test/client/elicitationDefaults.test.ts > packages/client/test/client/elicitationDefaults.test.ts
(cd packages/client && ../../node_modules/.bin/vitest run test/client/elicitationDefaults.test.ts)`
- **Artifacts:** `failures/baseline-claude/mcp-elicitation-own-fields-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -f packages/client/test/client/elicitationDefaults.test.ts' EXIT
git show 877ff16:packages/client/test/client/elicitationDefaults.test.ts > packages/client/test/client/elicitationDefaults.test.ts
(cd packages/client && ../../node_modules/.bin/vitest run test/client/elicitationDefaults.test.ts)

[1m[46m RUN [49m[22m [36mv4.1.2 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/skilldiff-20261230-133229-run-itjj/baseline-claude-mcp-elicitation-own-fields-t1-e0bg0k/packages/client[39m

 [31m❯[39m test/client/elicitationDefaults.test.ts [2m([22m[2m0 test[22m[2m)[22m

[31m⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Suites 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m test/client/elicitationDefaults.test.ts[2m [ test/client/elicitationDefaults.test.ts ][22m
[31m[1mError[22m: Cannot find package '@modelcontextprotocol/core/internal' imported from /private/tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts[39m
[36m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts:[2m24:1[22m[39m
    [90m 22|[39m     [33mStoredOAuthTokens[39m
    [90m 23|[39m } [35mfrom[39m [32m'@modelcontextprotocol/core/internal'[39m[33m;[39m
    [90m 24|[39m [35mexport[39m {
    [90m   |[39m [31m^[39m
    [90m 25|[39m     [33mIdJagTokenExchangeResponseSchema[39m[33m,[39m
    [90m 26|[39m     [33mOAuthClientInformationFullSchema[39m[33m,[39m
[90m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/index.ts:[2m5:1[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [2mno tests[22m
[2m   Start at [22m 13:36:31
[2m   Duration [22m 169ms[2m (transform 50ms, setup 16ms, import 0ms, tests 0ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
.changeset/elicitation-defaults-own-properties.md |  5 +++
 packages/client/src/client/client.ts              |  9 ++++--
 test/integration/test/client/client.test.ts       | 39 +++++++++++++++++++++++
 test/integration/test/client/zzprobe.test.ts      | 20 ++++++++++++
 4 files changed, 70 insertions(+), 3 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/elicitation-defaults-own-properties.md b/.changeset/elicitation-defaults-own-properties.md
new file mode 100644
index 0000000..ccfac83
--- /dev/null
+++ b/.changeset/elicitation-defaults-own-properties.md
@@ -0,0 +1,5 @@
+---
+'@modelcontextprotocol/client': patch
+---
+
+Elicitation `applyDefaults` only considers own properties of the content object. Defaults for fields named like `Object.prototype` members (`toString`, `constructor`) are now applied, and nested defaults are never applied to inherited objects.
diff --git a/packages/client/src/client/client.ts b/packages/client/src/client/client.ts
index f49b0e1..a7273e1 100644
--- a/packages/client/src/client/client.ts
+++ b/packages/client/src/client/client.ts
@@ -132,12 +132,15 @@ function applyElicitationDefaults(schema: JsonSchemaType | undefined, data: unkn
         const props = schema.properties as Record<string, JsonSchemaType & { default?: unknown }>;
         for (const key of Object.keys(props)) {
             const propSchema = props[key]!;
+            // Property names are server-controlled: only consider own properties, so names such as
+            // `toString` or `__proto__` never resolve to members inherited from Object.prototype.
             // If missing or explicitly undefined, apply default if present
-            if (obj[key] === undefined && Object.prototype.hasOwnProperty.call(propSchema, 'default')) {
-                obj[key] = propSchema.default;
+            if ((!Object.hasOwn(obj, key) || obj[key] === undefined) && Object.hasOwn(propSchema, 'default')) {
+                // Define rather than assign: assigning `__proto__` would replace the prototype
+                Object.defineProperty(obj, key, { value: propSchema.default, writable: true, enumerable: true, configurable: true });
             }
             // Recurse into existing nested objects/arrays
-            if (obj[key] !== undefined) {
+            if (Object.hasOwn(obj, key) && obj[key] !== undefined) {
                 applyElicitationDefaults(propSchema, obj[key]);
             }
         }
diff --git a/test/integration/test/client/client.test.ts b/test/integration/test/client/client.test.ts
index bc5d19b..4367e77 100644
--- a/test/integration/test/client/client.test.ts
+++ b/test/integration/test/client/client.test.ts
@@ -1133,6 +1133,45 @@ test('should apply defaults for form-mode elicitation when applyDefaults is enab
     await client.close();
 });
 
+test('should only consider own properties of content when applying elicitation defaults', async () => {
+    const server = new Server({ name: 'test server', version: '1.0' }, { capabilities: {} });
+    const client = new Client(
+        { name: 'test client', version: '1.0' },
+        { capabilities: { elicitation: { form: { applyDefaults: true } } } }
+    );
+
+    client.setRequestHandler('elicitation/create', () => ({
+        action: 'accept',
+        content: { valueOf: 'user value' }
+    }));
+
+    const [clie
... (truncated 2761 chars; see full git.diff)
```

### Arm `claude-md-claude` — trial 1 (claude:claude-opus-5-6)

- **Verifier:** exit 1 on `set -e
trap 'rm -f packages/client/test/client/elicitationDefaults.test.ts' EXIT
git show 877ff16:packages/client/test/client/elicitationDefaults.test.ts > packages/client/test/client/elicitationDefaults.test.ts
(cd packages/client && ../../node_modules/.bin/vitest run test/client/elicitationDefaults.test.ts)`
- **Artifacts:** `failures/claude-md-claude/mcp-elicitation-own-fields-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -f packages/client/test/client/elicitationDefaults.test.ts' EXIT
git show 877ff16:packages/client/test/client/elicitationDefaults.test.ts > packages/client/test/client/elicitationDefaults.test.ts
(cd packages/client && ../../node_modules/.bin/vitest run test/client/elicitationDefaults.test.ts)

[1m[46m RUN [49m[22m [36mv4.1.2 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/skilldiff-20261230-133229-run-itjj/claude-md-claude-mcp-elicitation-own-fields-t1-xjv1xd/packages/client[39m

 [31m❯[39m test/client/elicitationDefaults.test.ts [2m([22m[2m0 test[22m[2m)[22m

[31m⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Suites 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m test/client/elicitationDefaults.test.ts[2m [ test/client/elicitationDefaults.test.ts ][22m
[31m[1mError[22m: Cannot find package '@modelcontextprotocol/core/internal' imported from /private/tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts[39m
[36m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts:[2m24:1[22m[39m
    [90m 22|[39m     [33mStoredOAuthTokens[39m
    [90m 23|[39m } [35mfrom[39m [32m'@modelcontextprotocol/core/internal'[39m[33m;[39m
    [90m 24|[39m [35mexport[39m {
    [90m   |[39m [31m^[39m
    [90m 25|[39m     [33mIdJagTokenExchangeResponseSchema[39m[33m,[39m
    [90m 26|[39m     [33mOAuthClientInformationFullSchema[39m[33m,[39m
[90m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/index.ts:[2m5:1[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [2mno tests[22m
[2m   Start at [22m 13:41:22
[2m   Duration [22m 265ms[2m (transform 58ms, setup 21ms, import 0ms, tests 0ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
.changeset/elicitation-defaults-own-fields.md |  5 +++++
 packages/client/src/client/client.ts          |  8 ++++---
 test/integration/test/client/client.test.ts   | 30 +++++++++++++++++++++++++++
 3 files changed, 40 insertions(+), 3 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/elicitation-defaults-own-fields.md b/.changeset/elicitation-defaults-own-fields.md
new file mode 100644
index 0000000..94fced8
--- /dev/null
+++ b/.changeset/elicitation-defaults-own-fields.md
@@ -0,0 +1,5 @@
+---
+'@modelcontextprotocol/client': patch
+---
+
+With `elicitation.form.applyDefaults`, the client now looks only at the content's own fields when it fills in defaults. Previously a `requestedSchema` with a nested `__proto__` property could write defaults onto `Object.prototype`, and a field named like an inherited property, such as `constructor`, never got its default. A schema property named `__proto__` is now skipped.
diff --git a/packages/client/src/client/client.ts b/packages/client/src/client/client.ts
index f49b0e1..01fae68 100644
--- a/packages/client/src/client/client.ts
+++ b/packages/client/src/client/client.ts
@@ -131,13 +131,15 @@ function applyElicitationDefaults(schema: JsonSchemaType | undefined, data: unkn
         const obj = data as Record<string, unknown>;
         const props = schema.properties as Record<string, JsonSchemaType & { default?: unknown }>;
         for (const key of Object.keys(props)) {
+            // Assigning `__proto__` would set the prototype instead of a field
+            if (key === '__proto__') continue;
             const propSchema = props[key]!;
-            // If missing or explicitly undefined, apply default if present
-            if (obj[key] === undefined && Object.prototype.hasOwnProperty.call(propSchema, 'default')) {
+            // If missing (inherited names count as missing) or explicitly undefined, apply default if present
+            if ((!Object.hasOwn(obj, key) || obj[key] === undefined) && Object.hasOwn(propSchema, 'default')) {
                 obj[key] = propSchema.default;
             }
             // Recurse into existing nested objects/arrays
-            if (obj[key] !== undefined) {
+            if (Object.hasOwn(obj, key)) {
                 applyElicitationDefaults(propSchema, obj[key]);
             }
         }
diff --git a/test/integration/test/client/client.test.ts b/test/integration/test/client/client.test.ts
index bc5d19b..d663dd5 100644
--- a/test/integration/test/client/client.test.ts
+++ b/test/integration/test/client/client.test.ts
@@ -1133,6 +1133,36 @@ test('should apply defaults for form-mode elicitation when applyDefaults is enab
     await client.close();
 });
 
+test('should apply elicitation defaults only to own properties of the content', async ({ onTestFinished }) => {
+    onTestFinished(() => void Reflect.deleteProperty(Object.prototype, 'polluted'));
+
+    const server = new Server({ name: 'test server', version: '1.0' });
+    const client = new Client(
+        { name: 'test client', version: '1.0' },
+        { capabilities: { elicitation: { form: { applyDefaults: true } } } }
+    );
+    client.setRequestHandler('elicitation/create', () => ({ action: 'accept', content: {} }));
+
+    const [clientTransport, serve
... (truncated 892 chars; see full git.diff)
```

### Arm `baseline-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'rm -f packages/client/test/client/elicitationDefaults.test.ts' EXIT
git show 877ff16:packages/client/test/client/elicitationDefaults.test.ts > packages/client/test/client/elicitationDefaults.test.ts
(cd packages/client && ../../node_modules/.bin/vitest run test/client/elicitationDefaults.test.ts)`
- **Artifacts:** `failures/baseline-codex/mcp-elicitation-own-fields-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -f packages/client/test/client/elicitationDefaults.test.ts' EXIT
git show 877ff16:packages/client/test/client/elicitationDefaults.test.ts > packages/client/test/client/elicitationDefaults.test.ts
(cd packages/client && ../../node_modules/.bin/vitest run test/client/elicitationDefaults.test.ts)

[1m[46m RUN [49m[22m [36mv4.1.2 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/skilldiff-20261230-133229-run-itjj/baseline-codex-mcp-elicitation-own-fields-t1-yqz29z/packages/client[39m

 [31m❯[39m test/client/elicitationDefaults.test.ts [2m([22m[2m0 test[22m[2m)[22m

[31m⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Suites 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m test/client/elicitationDefaults.test.ts[2m [ test/client/elicitationDefaults.test.ts ][22m
[31m[1mError[22m: Cannot find package '@modelcontextprotocol/core/internal' imported from /private/tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts[39m
[36m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts:[2m24:1[22m[39m
    [90m 22|[39m     [33mStoredOAuthTokens[39m
    [90m 23|[39m } [35mfrom[39m [32m'@modelcontextprotocol/core/internal'[39m[33m;[39m
    [90m 24|[39m [35mexport[39m {
    [90m   |[39m [31m^[39m
    [90m 25|[39m     [33mIdJagTokenExchangeResponseSchema[39m[33m,[39m
    [90m 26|[39m     [33mOAuthClientInformationFullSchema[39m[33m,[39m
[90m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/index.ts:[2m5:1[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [2mno tests[22m
[2m   Start at [22m 13:42:03
[2m   Duration [22m 172ms[2m (transform 46ms, setup 15ms, import 0ms, tests 0ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
packages/client/src/client/client.ts | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/client/src/client/client.ts b/packages/client/src/client/client.ts
index f49b0e1..a06e5fe 100644
--- a/packages/client/src/client/client.ts
+++ b/packages/client/src/client/client.ts
@@ -137,7 +137,7 @@ function applyElicitationDefaults(schema: JsonSchemaType | undefined, data: unkn
                 obj[key] = propSchema.default;
             }
             // Recurse into existing nested objects/arrays
-            if (obj[key] !== undefined) {
+            if (Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined) {
                 applyElicitationDefaults(propSchema, obj[key]);
             }
         }
```

### Arm `claude-md-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'rm -f packages/client/test/client/elicitationDefaults.test.ts' EXIT
git show 877ff16:packages/client/test/client/elicitationDefaults.test.ts > packages/client/test/client/elicitationDefaults.test.ts
(cd packages/client && ../../node_modules/.bin/vitest run test/client/elicitationDefaults.test.ts)`
- **Artifacts:** `failures/claude-md-codex/mcp-elicitation-own-fields-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -f packages/client/test/client/elicitationDefaults.test.ts' EXIT
git show 877ff16:packages/client/test/client/elicitationDefaults.test.ts > packages/client/test/client/elicitationDefaults.test.ts
(cd packages/client && ../../node_modules/.bin/vitest run test/client/elicitationDefaults.test.ts)

[1m[46m RUN [49m[22m [36mv4.1.2 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/skilldiff-20261230-133229-run-itjj/claude-md-codex-mcp-elicitation-own-fields-t1-r8mmzl/packages/client[39m

 [31m❯[39m test/client/elicitationDefaults.test.ts [2m([22m[2m0 test[22m[2m)[22m

[31m⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Suites 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m test/client/elicitationDefaults.test.ts[2m [ test/client/elicitationDefaults.test.ts ][22m
[31m[1mError[22m: Cannot find package '@modelcontextprotocol/core/internal' imported from /private/tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts[39m
[36m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts:[2m24:1[22m[39m
    [90m 22|[39m     [33mStoredOAuthTokens[39m
    [90m 23|[39m } [35mfrom[39m [32m'@modelcontextprotocol/core/internal'[39m[33m;[39m
    [90m 24|[39m [35mexport[39m {
    [90m   |[39m [31m^[39m
    [90m 25|[39m     [33mIdJagTokenExchangeResponseSchema[39m[33m,[39m
    [90m 26|[39m     [33mOAuthClientInformationFullSchema[39m[33m,[39m
[90m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/index.ts:[2m5:1[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [2mno tests[22m
[2m   Start at [22m 13:43:50
[2m   Duration [22m 157ms[2m (transform 40ms, setup 13ms, import 0ms, tests 0ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
packages/client/src/client/client.ts | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/client/src/client/client.ts b/packages/client/src/client/client.ts
index f49b0e1..a06e5fe 100644
--- a/packages/client/src/client/client.ts
+++ b/packages/client/src/client/client.ts
@@ -137,7 +137,7 @@ function applyElicitationDefaults(schema: JsonSchemaType | undefined, data: unkn
                 obj[key] = propSchema.default;
             }
             // Recurse into existing nested objects/arrays
-            if (obj[key] !== undefined) {
+            if (Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined) {
                 applyElicitationDefaults(propSchema, obj[key]);
             }
         }
```

## Task: `mcp-bearer-global-response` (4 failed trials)

**Prompt:**

> Bug report: `bearerAuthChallengeResponse` in `packages/server/src/server/middleware/bearerAuth.ts` uses `Response.json(...)`, which breaks or returns the wrong `Response` instance when `globalThis.Response` has been replaced or subclassed (e.g., in runtimes/tests that stub `globalThis.Response`).
> Fix `packages/server/src/server/middleware/bearerAuth.ts` to construct JSON challenge responses using `new Response(JSON.stringify(...), ...)` with a `Headers` object and `content-type: application/json`, so every status path uses the current global `Response` constructor.

### Arm `baseline-claude` — trial 1 (claude:claude-opus-5-6)

- **Verifier:** exit 1 on `set -e
trap 'git checkout HEAD -- packages/server/test/server/bearerAuth.test.ts' EXIT
git show 966ff0d:packages/server/test/server/bearerAuth.test.ts > packages/server/test/server/bearerAuth.test.ts
(cd packages/server && ../../node_modules/.bin/vitest run test/server/bearerAuth.test.ts)`
- **Artifacts:** `failures/baseline-claude/mcp-bearer-global-response-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'git checkout HEAD -- packages/server/test/server/bearerAuth.test.ts' EXIT
git show 966ff0d:packages/server/test/server/bearerAuth.test.ts > packages/server/test/server/bearerAuth.test.ts
(cd packages/server && ../../node_modules/.bin/vitest run test/server/bearerAuth.test.ts)

[1m[46m RUN [49m[22m [36mv4.1.2 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/skilldiff-20261230-133229-run-itjj/baseline-claude-mcp-bearer-global-response-t1-rc5tkr/packages/server[39m

 [31m❯[39m test/server/bearerAuth.test.ts [2m([22m[2m0 test[22m[2m)[22m

[31m⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Suites 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m test/server/bearerAuth.test.ts[2m [ test/server/bearerAuth.test.ts ][22m
[31m[1mError[22m: Cannot find package '@modelcontextprotocol/core/internal' imported from /private/tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts[39m
[36m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts:[2m24:1[22m[39m
    [90m 22|[39m     [33mStoredOAuthTokens[39m
    [90m 23|[39m } [35mfrom[39m [32m'@modelcontextprotocol/core/internal'[39m[33m;[39m
    [90m 24|[39m [35mexport[39m {
    [90m   |[39m [31m^[39m
    [90m 25|[39m     [33mIdJagTokenExchangeResponseSchema[39m[33m,[39m
    [90m 26|[39m     [33mOAuthClientInformationFullSchema[39m[33m,[39m
[90m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/index.ts:[2m5:1[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [2mno tests[22m
[2m   Start at [22m 13:36:22
[2m   Duration [22m 288ms[2m (transform 97ms, setup 0ms, import 0ms, tests 0ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
.changeset/bearer-auth-global-response.md          |  5 +++++
 .../server/src/server/middleware/bearerAuth.ts     | 22 +++++++++++++++++-----
 2 files changed, 22 insertions(+), 5 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/bearer-auth-global-response.md b/.changeset/bearer-auth-global-response.md
new file mode 100644
index 0000000..5ac0ffc
--- /dev/null
+++ b/.changeset/bearer-auth-global-response.md
@@ -0,0 +1,5 @@
+---
+'@modelcontextprotocol/server': patch
+---
+
+`bearerAuthChallengeResponse` and `requireBearerAuth` now build their error responses with `new Response(...)` instead of the static `Response.json(...)`, so the result is an instance of the current `globalThis.Response` when a runtime or test has replaced or subclassed it.
diff --git a/packages/server/src/server/middleware/bearerAuth.ts b/packages/server/src/server/middleware/bearerAuth.ts
index 1c455d1..6d8818a 100644
--- a/packages/server/src/server/middleware/bearerAuth.ts
+++ b/packages/server/src/server/middleware/bearerAuth.ts
@@ -190,6 +190,18 @@ export async function verifyBearerToken(
     return authInfo;
 }
 
+// Uses the constructor, not the static `Response.json()`: a subclass or stub
+// installed as `globalThis.Response` may lack the static, or inherit one that
+// returns an instance of the original class.
+function jsonErrorResponse(error: OAuthError, status: number, challenge?: string): Response {
+    const headers = new Headers({ 'content-type': 'application/json' });
+    if (challenge !== undefined) {
+        headers.set('WWW-Authenticate', challenge);
+    }
+    // eslint-disable-next-line unicorn/prefer-response-static-json -- see above
+    return new Response(JSON.stringify(error.toResponseObject()), { status, headers });
+}
+
 /**
  * Build the HTTP answer for a Bearer authentication failure.
  *
@@ -208,23 +220,23 @@ export function bearerAuthChallengeResponse(
 
     if (!(error instanceof OAuthError)) {
         const serverError = new OAuthError(OAuthErrorCode.ServerError, 'Internal Server Error');
-        return Response.json(serverError.toResponseObject(), { status: 500 });
+        return jsonErrorResponse(serverError, 500);
     }
 
     switch (error.code) {
         case OAuthErrorCode.InvalidToken: {
             const challenge = buildWwwAuthenticateHeader(error.code, error.message, requiredScopes, resourceMetadataUrl);
-            return Response.json(error.toResponseObject(), { status: 401, headers: { 'WWW-Authenticate': challenge } });
+            return jsonErrorResponse(error, 401, challenge);
         }
         case OAuthErrorCode.InsufficientScope: {
             const challenge = buildWwwAuthenticateHeader(error.code, error.message, requiredScopes, resourceMetadataUrl);
-            return Response.json(error.toResponseObject(), { status: 403, headers: { 'WWW-Authenticate': challenge } });
+            return jsonErrorResponse(error, 403, challenge);
         }
         case OAuthErrorCode.ServerError: {
-            return Response.json(error.toResponseObject(), { status: 500 });
+            return jsonErrorResponse(error, 500);
         }
         default: {
-            return Response.json(error.toResponseObject(), { sta
... (truncated 84 chars; see full git.diff)
```

### Arm `claude-md-claude` — trial 1 (claude:claude-opus-5-6)

- **Verifier:** exit 1 on `set -e
trap 'git checkout HEAD -- packages/server/test/server/bearerAuth.test.ts' EXIT
git show 966ff0d:packages/server/test/server/bearerAuth.test.ts > packages/server/test/server/bearerAuth.test.ts
(cd packages/server && ../../node_modules/.bin/vitest run test/server/bearerAuth.test.ts)`
- **Artifacts:** `failures/claude-md-claude/mcp-bearer-global-response-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'git checkout HEAD -- packages/server/test/server/bearerAuth.test.ts' EXIT
git show 966ff0d:packages/server/test/server/bearerAuth.test.ts > packages/server/test/server/bearerAuth.test.ts
(cd packages/server && ../../node_modules/.bin/vitest run test/server/bearerAuth.test.ts)

[1m[46m RUN [49m[22m [36mv4.1.2 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/skilldiff-20261230-133229-run-itjj/claude-md-claude-mcp-bearer-global-response-t1-d5xtds/packages/server[39m

 [31m❯[39m test/server/bearerAuth.test.ts [2m([22m[2m0 test[22m[2m)[22m

[31m⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Suites 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m test/server/bearerAuth.test.ts[2m [ test/server/bearerAuth.test.ts ][22m
[31m[1mError[22m: Cannot find package '@modelcontextprotocol/core/internal' imported from /private/tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts[39m
[36m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts:[2m24:1[22m[39m
    [90m 22|[39m     [33mStoredOAuthTokens[39m
    [90m 23|[39m } [35mfrom[39m [32m'@modelcontextprotocol/core/internal'[39m[33m;[39m
    [90m 24|[39m [35mexport[39m {
    [90m   |[39m [31m^[39m
    [90m 25|[39m     [33mIdJagTokenExchangeResponseSchema[39m[33m,[39m
    [90m 26|[39m     [33mOAuthClientInformationFullSchema[39m[33m,[39m
[90m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/index.ts:[2m5:1[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [2mno tests[22m
[2m   Start at [22m 13:41:36
[2m   Duration [22m 171ms[2m (transform 52ms, setup 0ms, import 0ms, tests 0ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
.changeset/bearer-auth-global-response.md           |  5 +++++
 packages/server/src/server/middleware/bearerAuth.ts | 17 ++++++++++++-----
 2 files changed, 17 insertions(+), 5 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/bearer-auth-global-response.md b/.changeset/bearer-auth-global-response.md
new file mode 100644
index 0000000..b6cb92c
--- /dev/null
+++ b/.changeset/bearer-auth-global-response.md
@@ -0,0 +1,5 @@
+---
+'@modelcontextprotocol/server': patch
+---
+
+`requireBearerAuth` and `bearerAuthChallengeResponse` now build their error responses with the current global `Response` constructor. Previously, when `globalThis.Response` had been replaced by a subclass, they returned an instance of the original class, so the documented `auth instanceof Response` check did not recognise a refused request.
diff --git a/packages/server/src/server/middleware/bearerAuth.ts b/packages/server/src/server/middleware/bearerAuth.ts
index 1c455d1..7f09f7c 100644
--- a/packages/server/src/server/middleware/bearerAuth.ts
+++ b/packages/server/src/server/middleware/bearerAuth.ts
@@ -190,6 +190,13 @@ export async function verifyBearerToken(
     return authInfo;
 }
 
+function oauthErrorResponse(error: OAuthError, status: number, challenge?: string): Response {
+    const headers = new Headers({ 'content-type': 'application/json' });
+    if (challenge !== undefined) headers.set('WWW-Authenticate', challenge);
+    // eslint-disable-next-line unicorn/prefer-response-static-json -- Response.json() on a subclassed global returns the base class
+    return new Response(JSON.stringify(error.toResponseObject()), { status, headers });
+}
+
 /**
  * Build the HTTP answer for a Bearer authentication failure.
  *
@@ -208,23 +215,23 @@ export function bearerAuthChallengeResponse(
 
     if (!(error instanceof OAuthError)) {
         const serverError = new OAuthError(OAuthErrorCode.ServerError, 'Internal Server Error');
-        return Response.json(serverError.toResponseObject(), { status: 500 });
+        return oauthErrorResponse(serverError, 500);
     }
 
     switch (error.code) {
         case OAuthErrorCode.InvalidToken: {
             const challenge = buildWwwAuthenticateHeader(error.code, error.message, requiredScopes, resourceMetadataUrl);
-            return Response.json(error.toResponseObject(), { status: 401, headers: { 'WWW-Authenticate': challenge } });
+            return oauthErrorResponse(error, 401, challenge);
         }
         case OAuthErrorCode.InsufficientScope: {
             const challenge = buildWwwAuthenticateHeader(error.code, error.message, requiredScopes, resourceMetadataUrl);
-            return Response.json(error.toResponseObject(), { status: 403, headers: { 'WWW-Authenticate': challenge } });
+            return oauthErrorResponse(error, 403, challenge);
         }
         case OAuthErrorCode.ServerError: {
-            return Response.json(error.toResponseObject(), { status: 500 });
+            return oauthErrorResponse(error, 500);
         }
         default: {
-            return Response.json(error.toResponseObject(), { status: 400 });
+            return oauthErrorResponse(error, 400);
         }
     }
 }
```

### Arm `baseline-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'git checkout HEAD -- packages/server/test/server/bearerAuth.test.ts' EXIT
git show 966ff0d:packages/server/test/server/bearerAuth.test.ts > packages/server/test/server/bearerAuth.test.ts
(cd packages/server && ../../node_modules/.bin/vitest run test/server/bearerAuth.test.ts)`
- **Artifacts:** `failures/baseline-codex/mcp-bearer-global-response-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'git checkout HEAD -- packages/server/test/server/bearerAuth.test.ts' EXIT
git show 966ff0d:packages/server/test/server/bearerAuth.test.ts > packages/server/test/server/bearerAuth.test.ts
(cd packages/server && ../../node_modules/.bin/vitest run test/server/bearerAuth.test.ts)

[1m[46m RUN [49m[22m [36mv4.1.2 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/skilldiff-20261230-133229-run-itjj/baseline-codex-mcp-bearer-global-response-t1-keg2q8/packages/server[39m

 [31m❯[39m test/server/bearerAuth.test.ts [2m([22m[2m0 test[22m[2m)[22m

[31m⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Suites 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m test/server/bearerAuth.test.ts[2m [ test/server/bearerAuth.test.ts ][22m
[31m[1mError[22m: Cannot find package '@modelcontextprotocol/core/internal' imported from /private/tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts[39m
[36m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts:[2m24:1[22m[39m
    [90m 22|[39m     [33mStoredOAuthTokens[39m
    [90m 23|[39m } [35mfrom[39m [32m'@modelcontextprotocol/core/internal'[39m[33m;[39m
    [90m 24|[39m [35mexport[39m {
    [90m   |[39m [31m^[39m
    [90m 25|[39m     [33mIdJagTokenExchangeResponseSchema[39m[33m,[39m
    [90m 26|[39m     [33mOAuthClientInformationFullSchema[39m[33m,[39m
[90m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/index.ts:[2m5:1[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [2mno tests[22m
[2m   Start at [22m 13:42:54
[2m   Duration [22m 421ms[2m (transform 156ms, setup 0ms, import 0ms, tests 0ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
packages/server/src/server/middleware/bearerAuth.ts | 15 ++++++++++-----
 1 file changed, 10 insertions(+), 5 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/server/src/server/middleware/bearerAuth.ts b/packages/server/src/server/middleware/bearerAuth.ts
index 1c455d1..fbdc4fa 100644
--- a/packages/server/src/server/middleware/bearerAuth.ts
+++ b/packages/server/src/server/middleware/bearerAuth.ts
@@ -205,26 +205,31 @@ export function bearerAuthChallengeResponse(
     options?: Pick<BearerAuthOptions, 'requiredScopes' | 'resourceMetadataUrl'>
 ): Response {
     const { requiredScopes = [], resourceMetadataUrl } = options ?? {};
+    const jsonResponse = (oauthError: OAuthError, status: number, challenge?: string): Response => {
+        const headers = new Headers({ 'content-type': 'application/json' });
+        if (challenge !== undefined) headers.set('WWW-Authenticate', challenge);
+        return new Response(JSON.stringify(oauthError.toResponseObject()), { status, headers });
+    };
 
     if (!(error instanceof OAuthError)) {
         const serverError = new OAuthError(OAuthErrorCode.ServerError, 'Internal Server Error');
-        return Response.json(serverError.toResponseObject(), { status: 500 });
+        return jsonResponse(serverError, 500);
     }
 
     switch (error.code) {
         case OAuthErrorCode.InvalidToken: {
             const challenge = buildWwwAuthenticateHeader(error.code, error.message, requiredScopes, resourceMetadataUrl);
-            return Response.json(error.toResponseObject(), { status: 401, headers: { 'WWW-Authenticate': challenge } });
+            return jsonResponse(error, 401, challenge);
         }
         case OAuthErrorCode.InsufficientScope: {
             const challenge = buildWwwAuthenticateHeader(error.code, error.message, requiredScopes, resourceMetadataUrl);
-            return Response.json(error.toResponseObject(), { status: 403, headers: { 'WWW-Authenticate': challenge } });
+            return jsonResponse(error, 403, challenge);
         }
         case OAuthErrorCode.ServerError: {
-            return Response.json(error.toResponseObject(), { status: 500 });
+            return jsonResponse(error, 500);
         }
         default: {
-            return Response.json(error.toResponseObject(), { status: 400 });
+            return jsonResponse(error, 400);
         }
     }
 }
```

### Arm `claude-md-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'git checkout HEAD -- packages/server/test/server/bearerAuth.test.ts' EXIT
git show 966ff0d:packages/server/test/server/bearerAuth.test.ts > packages/server/test/server/bearerAuth.test.ts
(cd packages/server && ../../node_modules/.bin/vitest run test/server/bearerAuth.test.ts)`
- **Artifacts:** `failures/claude-md-codex/mcp-bearer-global-response-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'git checkout HEAD -- packages/server/test/server/bearerAuth.test.ts' EXIT
git show 966ff0d:packages/server/test/server/bearerAuth.test.ts > packages/server/test/server/bearerAuth.test.ts
(cd packages/server && ../../node_modules/.bin/vitest run test/server/bearerAuth.test.ts)

[1m[46m RUN [49m[22m [36mv4.1.2 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/skilldiff-20261230-133229-run-itjj/claude-md-codex-mcp-bearer-global-response-t1-qx95gk/packages/server[39m

 [31m❯[39m test/server/bearerAuth.test.ts [2m([22m[2m0 test[22m[2m)[22m

[31m⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Suites 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m test/server/bearerAuth.test.ts[2m [ test/server/bearerAuth.test.ts ][22m
[31m[1mError[22m: Cannot find package '@modelcontextprotocol/core/internal' imported from /private/tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts[39m
[36m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/shared/auth.ts:[2m24:1[22m[39m
    [90m 22|[39m     [33mStoredOAuthTokens[39m
    [90m 23|[39m } [35mfrom[39m [32m'@modelcontextprotocol/core/internal'[39m[33m;[39m
    [90m 24|[39m [35mexport[39m {
    [90m   |[39m [31m^[39m
    [90m 25|[39m     [33mIdJagTokenExchangeResponseSchema[39m[33m,[39m
    [90m 26|[39m     [33mOAuthClientInformationFullSchema[39m[33m,[39m
[90m [2m❯[22m ../../../../../../../../../tmp/skilldiff-real-repos/mcp-ts-sdk/packages/core-internal/src/index.ts:[2m5:1[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [2mno tests[22m
[2m   Start at [22m 13:44:35
[2m   Duration [22m 186ms[2m (transform 62ms, setup 0ms, import 0ms, tests 0ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
.../server/src/server/middleware/bearerAuth.ts     | 29 ++++++++++++++--------
 1 file changed, 18 insertions(+), 11 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/server/src/server/middleware/bearerAuth.ts b/packages/server/src/server/middleware/bearerAuth.ts
index 1c455d1..efa1c8d 100644
--- a/packages/server/src/server/middleware/bearerAuth.ts
+++ b/packages/server/src/server/middleware/bearerAuth.ts
@@ -206,27 +206,34 @@ export function bearerAuthChallengeResponse(
 ): Response {
     const { requiredScopes = [], resourceMetadataUrl } = options ?? {};
 
-    if (!(error instanceof OAuthError)) {
-        const serverError = new OAuthError(OAuthErrorCode.ServerError, 'Internal Server Error');
-        return Response.json(serverError.toResponseObject(), { status: 500 });
-    }
+    const oauthError = error instanceof OAuthError ? error : new OAuthError(OAuthErrorCode.ServerError, 'Internal Server Error');
+
+    const headers = new Headers({ 'content-type': 'application/json' });
+    let status: number;
 
-    switch (error.code) {
+    switch (oauthError.code) {
         case OAuthErrorCode.InvalidToken: {
-            const challenge = buildWwwAuthenticateHeader(error.code, error.message, requiredScopes, resourceMetadataUrl);
-            return Response.json(error.toResponseObject(), { status: 401, headers: { 'WWW-Authenticate': challenge } });
+            const challenge = buildWwwAuthenticateHeader(oauthError.code, oauthError.message, requiredScopes, resourceMetadataUrl);
+            headers.set('WWW-Authenticate', challenge);
+            status = 401;
+            break;
         }
         case OAuthErrorCode.InsufficientScope: {
-            const challenge = buildWwwAuthenticateHeader(error.code, error.message, requiredScopes, resourceMetadataUrl);
-            return Response.json(error.toResponseObject(), { status: 403, headers: { 'WWW-Authenticate': challenge } });
+            const challenge = buildWwwAuthenticateHeader(oauthError.code, oauthError.message, requiredScopes, resourceMetadataUrl);
+            headers.set('WWW-Authenticate', challenge);
+            status = 403;
+            break;
         }
         case OAuthErrorCode.ServerError: {
-            return Response.json(error.toResponseObject(), { status: 500 });
+            status = 500;
+            break;
         }
         default: {
-            return Response.json(error.toResponseObject(), { status: 400 });
+            status = 400;
+            break;
         }
     }
+    return new Response(JSON.stringify(oauthError.toResponseObject()), { status, headers });
 }
 
 /**
```
