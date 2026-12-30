# Holes Digest — `real-sveltejs-svelte` (20261230-154745-run-hqzp)

Deterministic failure harvest: **2** failed trial(s) out of **20** total.

## Task: `svelte-html-entity-whitespace-trim` (2 failed trials)

**Prompt:**

> Bug report: In Svelte's template whitespace normalization (`clean_nodes` in `packages/svelte/src/compiler/phases/3-transform/utils.js` and `packages/svelte/src/compiler/phases/patterns.js`), `data` (decoded) and `raw` (source) are both trimmed with `[ \t\r\n]` patterns. When whitespace is written as HTML character references (e.g. `&#32;`, `&#x20;`, `&Tab;`, `&NewLine;`, with/without leading zeros or semicolons, without matching longer codes like `&#325;`), `data` is trimmed/collapsed (matching SSR) while `raw` is left untouched in client HTML templates (e.g. `<span>&#32;Hello,&#32;</span>` renders `' Hello, '` on client mount instead of `'Hello,'`). Also, client `RegularElement` handling (`packages/svelte/src/compiler/phases/3-transform/client/visitors/RegularElement.js`) should not trim/clean text inside lowercase `<style>` elements (matching `<script>` and SSR).
> Fix client template whitespace trimming for character references while preserving `<style>` text and `&nbsp;`.

### Arm `baseline-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts`
- **Artifacts:** `failures/baseline-codex/svelte-html-entity-whitespace-trim-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/agent-ablate-20261230-154745-run-hqzp/baseline-codex-svelte-html-entity-whitespace-trim-t1-5h6h8u[39m

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 120[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 100[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (hydrate)[39m[32m 17[2mms[22m[39m

[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 2 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts[2m > [22mhtml-entity-whitespace-trim (dom)
[41m[1m FAIL [22m[49m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts[2m > [22mhtml-entity-whitespace-trim (hydrate)
[31m[1mAssertionError[22m: expected ' i{} ' to equal 'i{}'[39m

Expected: [32m"i{}"[39m
Received: [31m"[7m [27mi{}[7m [27m"[39m

[36m [2m❯[22m Object.test packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim/_config.js:[2m17:10[22m[39m
    [90m 15|[39m
    [90m 16|[39m   // ...but only a lowercase `<style>` is parsed that way, so this one…
    [90m 17|[39m   assert[33m.[39m[34mequal[39m(markup[33m.[39mtextContent[33m,[39m [32m'i{}'[39m)[33m;[39m
    [90m   |[39m          [31m^[39m
    [90m 18|[39m  }
    [90m 19|[39m })[33m;[39m
[90m [2m❯[22m run_test_variant packages/svelte/tests/runtime-legacy/shared.ts:[2m581:19[22m[39m
[90m [2m❯[22m packages/svelte/tests/runtime-legacy/shared.ts:[2m237:4[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[2m | [22m[33m4 skipped[39m[90m (5)[39m
[2m      Tests [22m [1m[31m2 failed[39m[22m[2m | [22m[33m4 skipped[39m[90m (6)[39m
[2m   Start at [22m 16:08:46
[2m   Duration [22m 9.76s[2m (transform 35.70s, setup 0ms, import 41.69s, tests 120ms, environment 3.48s)[22m
```

**Agent diff stat:**
```text
.../3-transform/client/visitors/RegularElement.js      |  2 +-
 .../svelte/src/compiler/phases/3-transform/utils.js    | 12 +++++++-----
 packages/svelte/src/compiler/phases/patterns.js        |  5 +++++
 .../samples/character-reference-whitespace/_config.js  | 18 ++++++++++++++++++
 .../samples/character-reference-whitespace/main.svelte |  1 +
 5 files changed, 32 insertions(+), 6 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/packages/svelte/src/compiler/phases/3-transform/client/visitors/RegularElement.js b/packages/svelte/src/compiler/phases/3-transform/client/visitors/RegularElement.js
index 9b30b676..918867d1 100644
--- a/packages/svelte/src/compiler/phases/3-transform/client/visitors/RegularElement.js
+++ b/packages/svelte/src/compiler/phases/3-transform/client/visitors/RegularElement.js
@@ -339,7 +339,7 @@ export function RegularElement(node, context) {
 		context.path,
 		state.metadata.namespace,
 		state,
-		name === 'script' || state.preserve_whitespace,
+		name === 'script' || name === 'style' || state.preserve_whitespace,
 		state.options.preserveComments
 	);
 
diff --git a/packages/svelte/src/compiler/phases/3-transform/utils.js b/packages/svelte/src/compiler/phases/3-transform/utils.js
index d0aefd5f..1b033ccd 100644
--- a/packages/svelte/src/compiler/phases/3-transform/utils.js
+++ b/packages/svelte/src/compiler/phases/3-transform/utils.js
@@ -3,8 +3,10 @@
 /** @import { Node, Expression, CallExpression, MemberExpression } from 'estree' */
 import {
 	regex_ends_with_whitespaces,
+	regex_ends_with_whitespaces_raw,
 	regex_not_whitespace,
-	regex_starts_with_whitespaces
+	regex_starts_with_whitespaces,
+	regex_starts_with_whitespaces_raw
 } from '../patterns.js';
 import * as e from '../../errors.js';
 import { walk } from 'zimmerframe';
@@ -244,7 +246,7 @@ export function clean_nodes(
 		}
 
 		if (first?.type === 'Text') {
-			first.raw = first.raw.replace(regex_starts_with_whitespaces, '');
+			first.raw = first.raw.replace(regex_starts_with_whitespaces_raw, '');
 			first.data = first.data.replace(regex_starts_with_whitespaces, '');
 		}
 
@@ -257,7 +259,7 @@ export function clean_nodes(
 		}
 
 		if (last?.type === 'Text') {
-			last.raw = last.raw.replace(regex_ends_with_whitespaces, '');
+			last.raw = last.raw.replace(regex_ends_with_whitespaces_raw, '');
 			last.data = last.data.replace(regex_ends_with_whitespaces, '');
 		}
 
@@ -294,13 +296,13 @@ export function clean_nodes(
 						prev_is_text_ending_with_whitespace ? '' : ' '
 					);
 					node.raw = node.raw.replace(
-						regex_starts_with_whitespaces,
+						regex_starts_with_whitespaces_raw,
 						prev_is_text_ending_with_whitespace ? '' : ' '
 					);
 				}
 				if (next?.type !== 'ExpressionTag') {
 					node.data = node.data.replace(regex_ends_with_whitespaces, ' ');
-					node.raw = node.raw.replace(regex_ends_with_whitespaces, ' ');
+					node.raw = node.raw.replace(regex_ends_with_whitespaces_raw, ' ');
 				}
 				if (node.data && (node.data !== ' ' || !can_remove_entirely)) {
 					trimmed.push(node);
diff --git a/packages/svelte/src/compiler/phases/patterns.js b/packages/svelte/src/compiler/phases/patterns.js
index 065b2009..be22b87b 100644
--- a/packages/svelte/src/compiler/phases/patterns.js
+++ b/packages/svelte/src/compiler/phases/patterns.js
@@ -4,6 +4,11 @@ export const regex_starts_with_whitespace = /^\s/;
 export const regex_starts_with_whitespaces = /
... (truncated 2406 chars; see full git.diff)
```

### Arm `agents-md-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts`
- **Artifacts:** `failures/agents-md-codex/svelte-html-entity-whitespace-trim-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/agent-ablate-20261230-154745-run-hqzp/agents-md-codex-svelte-html-entity-whitespace-trim-t1-do3qkb[39m

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 140[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 113[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (hydrate)[39m[32m 24[2mms[22m[39m

[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 2 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts[2m > [22mhtml-entity-whitespace-trim (dom)
[41m[1m FAIL [22m[49m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts[2m > [22mhtml-entity-whitespace-trim (hydrate)
[31m[1mAssertionError[22m: expected ' i{} ' to equal 'i{}'[39m

Expected: [32m"i{}"[39m
Received: [31m"[7m [27mi{}[7m [27m"[39m

[36m [2m❯[22m Object.test packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim/_config.js:[2m17:10[22m[39m
    [90m 15|[39m
    [90m 16|[39m   // ...but only a lowercase `<style>` is parsed that way, so this one…
    [90m 17|[39m   assert[33m.[39m[34mequal[39m(markup[33m.[39mtextContent[33m,[39m [32m'i{}'[39m)[33m;[39m
    [90m   |[39m          [31m^[39m
    [90m 18|[39m  }
    [90m 19|[39m })[33m;[39m
[90m [2m❯[22m run_test_variant packages/svelte/tests/runtime-legacy/shared.ts:[2m581:19[22m[39m
[90m [2m❯[22m packages/svelte/tests/runtime-legacy/shared.ts:[2m237:4[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[2m | [22m[33m4 skipped[39m[90m (5)[39m
[2m      Tests [22m [1m[31m2 failed[39m[22m[2m | [22m[33m4 skipped[39m[90m (6)[39m
[2m   Start at [22m 16:14:15
[2m   Duration [22m 8.60s[2m (transform 30.89s, setup 0ms, import 37.31s, tests 140ms, environment 3.75s)[22m
```

**Agent diff stat:**
```text
.changeset/fix-entity-whitespace.md                        |  5 +++++
 .../phases/3-transform/client/visitors/RegularElement.js   |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js   | 12 +++++++-----
 packages/svelte/src/compiler/phases/patterns.js            |  5 +++++
 .../samples/html-entity-whitespace/_config.js              | 14 ++++++++++++++
 .../samples/html-entity-whitespace/main.svelte             |  7 +++++++
 6 files changed, 39 insertions(+), 6 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/fix-entity-whitespace.md b/.changeset/fix-entity-whitespace.md
new file mode 100644
index 00000000..59685a8c
--- /dev/null
+++ b/.changeset/fix-entity-whitespace.md
@@ -0,0 +1,5 @@
+---
+'svelte': patch
+---
+
+fix: normalize character references for whitespace in client templates
diff --git a/packages/svelte/src/compiler/phases/3-transform/client/visitors/RegularElement.js b/packages/svelte/src/compiler/phases/3-transform/client/visitors/RegularElement.js
index 9b30b676..918867d1 100644
--- a/packages/svelte/src/compiler/phases/3-transform/client/visitors/RegularElement.js
+++ b/packages/svelte/src/compiler/phases/3-transform/client/visitors/RegularElement.js
@@ -339,7 +339,7 @@ export function RegularElement(node, context) {
 		context.path,
 		state.metadata.namespace,
 		state,
-		name === 'script' || state.preserve_whitespace,
+		name === 'script' || name === 'style' || state.preserve_whitespace,
 		state.options.preserveComments
 	);
 
diff --git a/packages/svelte/src/compiler/phases/3-transform/utils.js b/packages/svelte/src/compiler/phases/3-transform/utils.js
index d0aefd5f..9c6185de 100644
--- a/packages/svelte/src/compiler/phases/3-transform/utils.js
+++ b/packages/svelte/src/compiler/phases/3-transform/utils.js
@@ -3,8 +3,10 @@
 /** @import { Node, Expression, CallExpression, MemberExpression } from 'estree' */
 import {
 	regex_ends_with_whitespaces,
+	regex_ends_with_raw_whitespaces,
 	regex_not_whitespace,
-	regex_starts_with_whitespaces
+	regex_starts_with_whitespaces,
+	regex_starts_with_raw_whitespaces
 } from '../patterns.js';
 import * as e from '../../errors.js';
 import { walk } from 'zimmerframe';
@@ -244,7 +246,7 @@ export function clean_nodes(
 		}
 
 		if (first?.type === 'Text') {
-			first.raw = first.raw.replace(regex_starts_with_whitespaces, '');
+			first.raw = first.raw.replace(regex_starts_with_raw_whitespaces, '');
 			first.data = first.data.replace(regex_starts_with_whitespaces, '');
 		}
 
@@ -257,7 +259,7 @@ export function clean_nodes(
 		}
 
 		if (last?.type === 'Text') {
-			last.raw = last.raw.replace(regex_ends_with_whitespaces, '');
+			last.raw = last.raw.replace(regex_ends_with_raw_whitespaces, '');
 			last.data = last.data.replace(regex_ends_with_whitespaces, '');
 		}
 
@@ -294,13 +296,13 @@ export function clean_nodes(
 						prev_is_text_ending_with_whitespace ? '' : ' '
 					);
 					node.raw = node.raw.replace(
-						regex_starts_with_whitespaces,
+						regex_starts_with_raw_whitespaces,
 						prev_is_text_ending_with_whitespace ? '' : ' '
 					);
 				}
 				if (next?.type !== 'ExpressionTag') {
 					node.data = node.data.replace(regex_ends_with_whitespaces, ' ');
-					node.raw = node.raw.replace(regex_ends_with_whitespaces, ' ');
+					node.raw = node.raw.replace(regex_ends_with_raw_whitespaces, ' ');
 				}
 				if (node.data && (node.data !== ' ' || !can_remove_entirely)) {
 					trimmed.push(node);
diff --git a/packages/svelte/src/compiler/phases/patterns.js
... (truncated 2607 chars; see full git.diff)
```
