# Holes Digest — `real-mcp-typescript-sdk` (20261230-210444-run-eq1j)

Deterministic failure harvest: **4** failed trial(s) out of **20** total.

## Task: `mcp-uri-template-multi` (4 failed trials)

**Prompt:**

> Bug report: `UriTemplate.match()` in `packages/core-internal/src/shared/uriTemplate.ts` does not extract all variables from multi-variable simple expressions such as `{a,b,c}`, `{a,b}/{c}`, `{a,b}{?q}`, `{a,b},{c*}` (including partial/empty values like `x,y` or `x,` while rejecting `,y`, `x,y,z` for `{a,b}`, or `x/y`). Also, when expanding `{a,b}` (simple unexploded multi-variable expressions), commas inside variable values must be percent-encoded (`%2C`) so round-trip `match()` splits variables unambiguously.
> Fix `packages/core-internal/src/shared/uriTemplate.ts` while keeping all existing URI template tests passing.

### Arm `baseline-claude` — trial 1 (claude:claude-opus-5-6)

- **Verifier:** exit 1 on `set -e
trap 'git checkout HEAD -- packages/core-internal/test/shared/uriTemplate.test.ts' EXIT
git show 5b47fd0:packages/core-internal/test/shared/uriTemplate.test.ts > packages/core-internal/test/shared/uriTemplate.test.ts
(cd packages/core-internal && ../../node_modules/.bin/vitest run test/shared/uriTemplate.test.ts)`
- **Artifacts:** `failures/baseline/mcp-uri-template-multi-trial-1`

**Verifier output (tail):**
```text
... (57 earlier lines omitted)
       [32m✓[39m should handle overlapping variable names[32m 0[2mms[22m[39m
       [32m✓[39m should handle empty segments[32m 0[2mms[22m[39m
       [32m✓[39m should handle maximum template expression limit[32m 110[2mms[22m[39m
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
[2m   Start at [22m 21:06:48
[2m   Duration [22m 1.51s[2m (transform 205ms, setup 0ms, import 325ms, tests 273ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
.changeset/uri-template-multi-variable.md        |  6 ++++
 packages/core-internal/src/shared/uriTemplate.ts | 40 ++++++++++++++++--------
 2 files changed, 33 insertions(+), 13 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/uri-template-multi-variable.md b/.changeset/uri-template-multi-variable.md
new file mode 100644
index 0000000..1ffe58f
--- /dev/null
+++ b/.changeset/uri-template-multi-variable.md
@@ -0,0 +1,6 @@
+---
+'@modelcontextprotocol/client': patch
+'@modelcontextprotocol/server': patch
+---
+
+`UriTemplate.match()` now extracts every variable from multi-variable expressions such as `{a,b}`. Expanding such an expression now percent-encodes its values, so a comma inside a value can be told apart from the separators.
diff --git a/packages/core-internal/src/shared/uriTemplate.ts b/packages/core-internal/src/shared/uriTemplate.ts
index 350a1dd..07d88fb 100644
--- a/packages/core-internal/src/shared/uriTemplate.ts
+++ b/packages/core-internal/src/shared/uriTemplate.ts
@@ -138,7 +138,10 @@ export class UriTemplate {
         if (part.names.length > 1) {
             const values = part.names.map(name => variables[name]).filter(v => v !== undefined);
             if (values.length === 0) return '';
-            return values.map(v => (Array.isArray(v) ? v[0] : v)).join(',');
+            const strings = values.map(v => (Array.isArray(v) ? v[0] : v) ?? '');
+            // Encode commas inside values so that match() can tell them apart from the separators.
+            const isSimpleList = part.operator === '' && !part.exploded;
+            return (isSimpleList ? strings.map(v => this.encodeValue(v, part.operator)) : strings).join(',');
         }
 
         const value = variables[part.name];
@@ -207,8 +210,9 @@ export class UriTemplate {
         operator: string;
         names: string[];
         exploded: boolean;
-    }): Array<{ pattern: string; name: string }> {
-        const patterns: Array<{ pattern: string; name: string }> = [];
+    }): Array<{ pattern: string; names: string[] }> {
+        // Each pattern has one capture group, holding a comma-separated value for each of its names.
+        const patterns: Array<{ pattern: string; names: string[] }> = [];
 
         // Validate variable name length for matching
         for (const name of part.names) {
@@ -221,14 +225,19 @@ export class UriTemplate {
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
+            // Expansion omits undefined variables, so trailing values may be missing.
+            patterns.push({ pattern: `([^/,]+(?:,[^/,]*){0,${part.names.length - 1}})`, names: part.names });
+            return patterns;
+        }
+
         let pattern: string;
-        const name = part.name;
 
         switch (part.operator) {
             case '': {
@@ -253,14 +262,14 @@ export class UriTemplate {
             }
         }
... (truncated 1983 chars; see full git.diff)
```

### Arm `claude-md-claude` — trial 1 (claude:claude-opus-5-6)

- **Verifier:** exit 1 on `set -e
trap 'git checkout HEAD -- packages/core-internal/test/shared/uriTemplate.test.ts' EXIT
git show 5b47fd0:packages/core-internal/test/shared/uriTemplate.test.ts > packages/core-internal/test/shared/uriTemplate.test.ts
(cd packages/core-internal && ../../node_modules/.bin/vitest run test/shared/uriTemplate.test.ts)`
- **Artifacts:** `failures/claude-md/mcp-uri-template-multi-trial-1`

**Verifier output (tail):**
```text
... (57 earlier lines omitted)
       [32m✓[39m should handle overlapping variable names[32m 0[2mms[22m[39m
       [32m✓[39m should handle empty segments[32m 0[2mms[22m[39m
       [32m✓[39m should handle maximum template expression limit[32m 13[2mms[22m[39m
       [32m✓[39m should handle maximum variable name length[32m 1[2mms[22m[39m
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
[2m   Start at [22m 21:14:42
[2m   Duration [22m 505ms[2m (transform 129ms, setup 0ms, import 180ms, tests 80ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
.changeset/uri-template-multi-variable.md        |  8 ++++++
 packages/core-internal/src/shared/uriTemplate.ts | 36 ++++++++++++++++--------
 2 files changed, 32 insertions(+), 12 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/uri-template-multi-variable.md b/.changeset/uri-template-multi-variable.md
new file mode 100644
index 0000000..7d0b18a
--- /dev/null
+++ b/.changeset/uri-template-multi-variable.md
@@ -0,0 +1,8 @@
+---
+'@modelcontextprotocol/client': patch
+'@modelcontextprotocol/server': patch
+---
+
+`UriTemplate.match()` now extracts every variable of a simple multi-variable expression such as `{a,b}`, instead of only the first. Trailing variables missing from the URI are left out of the result.
+
+`UriTemplate.expand()` now percent-encodes the values of such an expression, as RFC 6570 requires and as `{a}` already did, so a comma inside a value becomes `%2C`. Values that were already percent-encoded before being passed to `{a,b}` are now encoded twice; pass them unencoded.
diff --git a/packages/core-internal/src/shared/uriTemplate.ts b/packages/core-internal/src/shared/uriTemplate.ts
index 350a1dd..b4c7d71 100644
--- a/packages/core-internal/src/shared/uriTemplate.ts
+++ b/packages/core-internal/src/shared/uriTemplate.ts
@@ -138,7 +138,9 @@ export class UriTemplate {
         if (part.names.length > 1) {
             const values = part.names.map(name => variables[name]).filter(v => v !== undefined);
             if (values.length === 0) return '';
-            return values.map(v => (Array.isArray(v) ? v[0] : v)).join(',');
+            const items = values.map(v => (Array.isArray(v) ? v[0] : v) ?? '');
+            // Encoding each value keeps a comma inside it distinct from the separators.
+            return (part.operator === '' && !part.exploded ? items.map(v => this.encodeValue(v, part.operator)) : items).join(',');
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
 
+        if (part.operator === '' && part.names.length > 1 && !part.exploded) {
+            // One group for the whole list, split in match(): an optional group per name would backtrack exponentially.
+            return [{ pattern: `([^/,]+(?:,[^/,]*){0,${part.names.length - 1}})`, names: part.names }];
+        }
+
         let pattern: string;
         const name = part.name;
 
@@ -253,14 +260,14 @@ export class UriTempla
... (truncated 1991 chars; see full git.diff)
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
       [32m✓[39m should handle maximum template expression limit[32m 15[2mms[22m[39m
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
[2m   Start at [22m 15:49:17
[2m   Duration [22m 369ms[2m (transform 50ms, setup 0ms, import 59ms, tests 50ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
packages/core-internal/src/shared/uriTemplate.ts | 17 +++++++++++++++--
 1 file changed, 15 insertions(+), 2 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/core-internal/src/shared/uriTemplate.ts b/packages/core-internal/src/shared/uriTemplate.ts
index 350a1dd..9f24b4f 100644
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
+                    return part.operator === '' && value !== undefined ? this.encodeValue(value, part.operator) : value;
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
       [32m✓[39m should handle maximum template expression limit[32m 21[2mms[22m[39m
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
[2m   Start at [22m 15:52:16
[2m   Duration [22m 739ms[2m (transform 131ms, setup 0ms, import 154ms, tests 110ms, environment 0ms)[22m
```

**Agent diff stat:**
```text
packages/core-internal/src/shared/uriTemplate.ts | 17 +++++++++++++++--
 1 file changed, 15 insertions(+), 2 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/core-internal/src/shared/uriTemplate.ts b/packages/core-internal/src/shared/uriTemplate.ts
index 350a1dd..89ab80c 100644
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
