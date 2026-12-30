# Holes Digest — `real-sveltejs-svelte` (20261230-160259-ablate-p9a5)

Deterministic failure harvest: **7** failed trial(s) out of **18** total.

## Task: `svelte-html-entity-whitespace-trim` (6 failed trials)

**Prompt:**

> Bug report: In Svelte's template whitespace normalization (`clean_nodes` in `packages/svelte/src/compiler/phases/3-transform/utils.js` and `packages/svelte/src/compiler/phases/patterns.js`), `data` (decoded) and `raw` (source) are both trimmed with `[ \t\r\n]` patterns. When whitespace is written as HTML character references (e.g. `&#32;`, `&#x20;`, `&Tab;`, `&NewLine;`, with/without leading zeros or semicolons, without matching longer codes like `&#325;`), `data` is trimmed/collapsed (matching SSR) while `raw` is left untouched in client HTML templates (e.g. `<span>&#32;Hello,&#32;</span>` renders `' Hello, '` on client mount instead of `'Hello,'`). Also, client `RegularElement` handling (`packages/svelte/src/compiler/phases/3-transform/client/visitors/RegularElement.js`) should not trim/clean text inside lowercase `<style>` elements (matching `<script>` and SSR).
> Fix client template whitespace trimming for character references while preserving `<style>` text and `&nbsp;`.

### Arm `full` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts`
- **Artifacts:** `failures/full/svelte-html-entity-whitespace-trim-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/agent-ablate-20261230-160259-ablate-p9a5/full-svelte-html-entity-whitespace-trim-t1-eemr65[39m

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 109[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 93[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (hydrate)[39m[32m 13[2mms[22m[39m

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
[2m   Start at [22m 16:05:07
[2m   Duration [22m 8.20s[2m (transform 26.43s, setup 0ms, import 32.34s, tests 109ms, environment 5.28s)[22m
```

**Agent diff stat:**
```text
.changeset/fix-entity-whitespace.md                         |  5 +++++
 .../phases/3-transform/client/visitors/RegularElement.js    |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js    | 12 +++++++-----
 packages/svelte/src/compiler/phases/patterns.js             |  5 +++++
 .../runtime-runes/samples/entity-whitespace/_config.js      | 13 +++++++++++++
 .../runtime-runes/samples/entity-whitespace/main.svelte     |  1 +
 6 files changed, 32 insertions(+), 6 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/fix-entity-whitespace.md b/.changeset/fix-entity-whitespace.md
new file mode 100644
index 00000000..c3e8a40f
--- /dev/null
+++ b/.changeset/fix-entity-whitespace.md
@@ -0,0 +1,5 @@
+---
+'svelte': patch
+---
+
+fix: normalize character references to whitespace in client templates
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
... (truncated 2559 chars; see full git.diff)
```

### Arm `without-security-policy` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts`
- **Artifacts:** `failures/without-security-policy/svelte-html-entity-whitespace-trim-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/agent-ablate-20261230-160259-ablate-p9a5/without-security-policy-svelte-html-entity-whitespace-trim-t1-03cabr[39m

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 121[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 95[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (hydrate)[39m[32m 23[2mms[22m[39m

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
[2m   Start at [22m 16:08:41
[2m   Duration [22m 6.73s[2m (transform 23.23s, setup 0ms, import 28.57s, tests 121ms, environment 2.88s)[22m
```

**Agent diff stat:**
```text
.changeset/fix-entity-whitespace.md                         |  5 +++++
 .../phases/3-transform/client/visitors/RegularElement.js    |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js    | 12 +++++++-----
 packages/svelte/src/compiler/phases/patterns.js             |  5 +++++
 .../samples/entity-whitespace-normalization/_config.js      | 13 +++++++++++++
 .../samples/entity-whitespace-normalization/main.svelte     |  8 ++++++++
 6 files changed, 39 insertions(+), 6 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/fix-entity-whitespace.md b/.changeset/fix-entity-whitespace.md
new file mode 100644
index 00000000..f901d704
--- /dev/null
+++ b/.changeset/fix-entity-whitespace.md
@@ -0,0 +1,5 @@
+---
+'svelte': patch
+---
+
+fix: normalize character references for whitespace in client templates and preserve style text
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
diff --git a/packages/svelte/src/com
... (truncated 2601 chars; see full git.diff)
```

### Arm `without-quick-reference` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts`
- **Artifacts:** `failures/without-quick-reference/svelte-html-entity-whitespace-trim-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/agent-ablate-20261230-160259-ablate-p9a5/without-quick-reference-svelte-html-entity-whitespace-trim-t1-dyw1zp[39m

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 162[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 120[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (hydrate)[39m[32m 39[2mms[22m[39m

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
[2m   Start at [22m 16:11:15
[2m   Duration [22m 9.06s[2m (transform 32.00s, setup 0ms, import 38.50s, tests 162ms, environment 4.31s)[22m
```

**Agent diff stat:**
```text
.../phases/3-transform/client/visitors/RegularElement.js    |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js    | 12 +++++++-----
 packages/svelte/src/compiler/phases/patterns.js             |  4 ++++
 .../samples/whitespace-character-references/_config.js      | 13 +++++++++++++
 .../samples/whitespace-character-references/main.svelte     |  1 +
 5 files changed, 26 insertions(+), 6 deletions(-)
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
index 065b2009..9204d1d8 100644
--- a/packages/svelte/src/compiler/phases/patterns.js
+++ b/packages/svelte/src/compiler/phases/patterns.js
@@ -4,6 +4,10 @@ export const regex_starts_with_whitespace = /^\s/;
 export const regex_starts_with_whitespaces = /
... (truncated 2203 chars; see full git.diff)
```

### Arm `without-tests` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts`
- **Artifacts:** `failures/without-tests/svelte-html-entity-whitespace-trim-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/agent-ablate-20261230-160259-ablate-p9a5/without-tests-svelte-html-entity-whitespace-trim-t1-brnimg[39m

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 120[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 103[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (hydrate)[39m[32m 14[2mms[22m[39m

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
[2m   Start at [22m 16:14:21
[2m   Duration [22m 7.78s[2m (transform 26.98s, setup 0ms, import 33.03s, tests 120ms, environment 3.72s)[22m
```

**Agent diff stat:**
```text
.changeset/fix-encoded-whitespace.md                         |  5 +++++
 .../phases/3-transform/client/visitors/RegularElement.js     |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js     | 12 +++++++-----
 packages/svelte/src/compiler/phases/patterns.js              |  5 +++++
 4 files changed, 18 insertions(+), 6 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/fix-encoded-whitespace.md b/.changeset/fix-encoded-whitespace.md
new file mode 100644
index 00000000..935fad57
--- /dev/null
+++ b/.changeset/fix-encoded-whitespace.md
@@ -0,0 +1,5 @@
+---
+'svelte': patch
+---
+
+fix: normalize whitespace character references in client templates and preserve style text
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
diff --git a/packages/svelte/src/comp
... (truncated 1115 chars; see full git.diff)
```

### Arm `without-pull-requests` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts`
- **Artifacts:** `failures/without-pull-requests/svelte-html-entity-whitespace-trim-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/agent-ablate-20261230-160259-ablate-p9a5/without-pull-requests-svelte-html-entity-whitespace-trim-t1-58hzfj[39m

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[33m 360[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[33m 320[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (hydrate)[39m[32m 37[2mms[22m[39m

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
[2m   Start at [22m 16:17:55
[2m   Duration [22m 10.55s[2m (transform 41.13s, setup 0ms, import 47.41s, tests 360ms, environment 2.81s)[22m
```

**Agent diff stat:**
```text
.changeset/quiet-entities-trim.md                         |  5 +++++
 .../phases/3-transform/client/visitors/RegularElement.js  |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js  | 12 +++++++-----
 packages/svelte/src/compiler/phases/patterns.js           |  4 ++++
 .../samples/html-entity-whitespace/_config.js             | 15 +++++++++++++++
 .../samples/html-entity-whitespace/main.svelte            | 10 ++++++++++
 6 files changed, 42 insertions(+), 6 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/quiet-entities-trim.md b/.changeset/quiet-entities-trim.md
new file mode 100644
index 00000000..257372ce
--- /dev/null
+++ b/.changeset/quiet-entities-trim.md
@@ -0,0 +1,5 @@
+---
+'svelte': patch
+---
+
+fix: trim whitespace character references consistently in client templates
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
diff --git a/packages/svelte/src/compiler/phases/patterns.js b
... (truncated 2740 chars; see full git.diff)
```

### Arm `without-brevity` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts`
- **Artifacts:** `failures/without-brevity/svelte-html-entity-whitespace-trim-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/agent-ablate-20261230-160259-ablate-p9a5/without-brevity-svelte-html-entity-whitespace-trim-t1-xjdswn[39m

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 79[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 67[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (hydrate)[39m[32m 10[2mms[22m[39m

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
[2m   Start at [22m 16:22:15
[2m   Duration [22m 4.17s[2m (transform 14.43s, setup 0ms, import 18.13s, tests 79ms, environment 1.62s)[22m
```

**Agent diff stat:**
```text
.changeset/tidy-entities.md                                    |  5 +++++
 .../phases/3-transform/client/visitors/RegularElement.js       |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js       | 10 ++++++----
 packages/svelte/src/compiler/phases/patterns.js                |  5 +++++
 .../samples/whitespace-entity-normalization/_config.js         | 10 ++++++++++
 .../samples/whitespace-entity-normalization/main.svelte        |  1 +
 6 files changed, 28 insertions(+), 5 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/tidy-entities.md b/.changeset/tidy-entities.md
new file mode 100644
index 00000000..e34998fe
--- /dev/null
+++ b/.changeset/tidy-entities.md
@@ -0,0 +1,5 @@
+---
+'svelte': patch
+---
+
+fix: normalize whitespace character references in client templates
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
index d0aefd5f..9fbc18bb 100644
--- a/packages/svelte/src/compiler/phases/3-transform/utils.js
+++ b/packages/svelte/src/compiler/phases/3-transform/utils.js
@@ -3,7 +3,9 @@
 /** @import { Node, Expression, CallExpression, MemberExpression } from 'estree' */
 import {
 	regex_ends_with_whitespaces,
+	regex_ends_with_raw_whitespaces,
 	regex_not_whitespace,
+	regex_starts_with_raw_whitespaces,
 	regex_starts_with_whitespaces
 } from '../patterns.js';
 import * as e from '../../errors.js';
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
diff --git a/packages/svelte/src/compiler/phases/patterns.js b/packages/svelte/src/compiler/phases/patterns.js
index 065b2009..adbe47e1 100644
--- a/packages/
... (truncated 2496 chars; see full git.diff)
```

## Task: `svelte-css-invalid-escape` (1 failed trial)

**Prompt:**

> Bug report: `read_identifier` in `packages/svelte/src/compiler/phases/1-parse/read/style.js` calls `String.fromCodePoint(parseInt(sequence.slice(1), 16))` on CSS Unicode escape sequences without validating the code point. Per the CSS Syntax spec, code point `0`, surrogate code points (`0xD800`–`0xDFFF`), and code points greater than `0x10FFFF` (like `\ffffff` or `\110000`) must decode to the replacement character `U+FFFD` (`\ufffd`) instead of crashing with `RangeError` or emitting invalid characters.
> Fix `packages/svelte/src/compiler/phases/1-parse/read/style.js` to handle invalid/out-of-range CSS Unicode escapes cleanly.

### Arm `without-quick-reference` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'rm -rf packages/svelte/tests/css/samples/invalid-escape-sequences && git checkout HEAD -- packages/svelte/tests/print/samples/css-escape-sequences' EXIT
git archive 86e9674d packages/svelte/tests/css/samples/invalid-escape-sequences | tar -x
git show 86e9674d:packages/svelte/tests/print/samples/css-escape-sequences/input.svelte > packages/svelte/tests/print/samples/css-escape-sequences/input.svelte
git show 86e9674d:packages/svelte/tests/print/samples/css-escape-sequences/output.svelte > packages/svelte/tests/print/samples/css-escape-sequences/output.svelte
FILTER=invalid-escape-sequences ./node_modules/.bin/vitest run packages/svelte/tests/css/test.ts
FILTER=css-escape-sequences ./node_modules/.bin/vitest run packages/svelte/tests/print/test.ts`
- **Artifacts:** `failures/without-quick-reference/svelte-css-invalid-escape-trial-1`

**Verifier output (tail):**
```text
... (4 earlier lines omitted)
git show 86e9674d:packages/svelte/tests/print/samples/css-escape-sequences/output.svelte > packages/svelte/tests/print/samples/css-escape-sequences/output.svelte
FILTER=invalid-escape-sequences ./node_modules/.bin/vitest run packages/svelte/tests/css/test.ts
FILTER=css-escape-sequences ./node_modules/.bin/vitest run packages/svelte/tests/print/test.ts

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m/private/var/folders/rz/8bmpkqgj6rvch4m1v26rmnth0000gn/T/agent-ablate-20261230-160259-ablate-p9a5/without-quick-reference-svelte-css-invalid-escape-t1-3ns5th[39m

 [31m❯[39m [30m[42m svelte [49m[39m packages/svelte/tests/css/test.ts [2m([22m[2m1 test[22m[2m | [22m[31m1 failed[39m[2m)[22m[32m 27[2mms[22m[39m
[31m   [31m×[31m invalid-escape-sequences[39m[32m 25[2mms[22m[39m

[31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 1 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m

[41m[1m FAIL [22m[49m [30m[42m svelte [49m[39m packages/svelte/tests/css/test.ts[2m > [22minvalid-escape-sequences
[31m[1mRangeError[22m: Invalid code point 16777215[39m
[36m [2m❯[22m read_identifier packages/svelte/src/compiler/phases/1-parse/read/style.js:[2m625:30[22m[39m
    [90m623|[39m    [35mconst[39m sequence [33m=[39m parser[33m.[39m[34mmatch_regex[39m([33mREGEX_UNICODE_SEQUENCE[39m)[33m;[39m
    [90m624|[39m    [35mif[39m (sequence) {
    [90m625|[39m     const character = String.fromCodePoint(parseInt(sequence.slice(1),…
    [90m   |[39m                              [31m^[39m
    [90m626|[39m     identifier [33m+=[39m character [33m===[39m [32m'\\'[39m [33m?[39m [32m'\\\\'[39m [33m:[39m character[33m;[39m
    [90m627|[39m     parser[33m.[39mindex [33m+=[39m sequence[33m.[39mlength[33m;[39m
[90m [2m❯[22m read_selector packages/svelte/src/compiler/phases/1-parse/read/style.js:[2m234:11[22m[39m
[90m [2m❯[22m read_selector_list packages/svelte/src/compiler/phases/1-parse/read/style.js:[2m141:17[22m[39m
[90m [2m❯[22m read_rule packages/svelte/src/compiler/phases/1-parse/read/style.js:[2m114:12[22m[39m
[90m [2m❯[22m read_body packages/svelte/src/compiler/phases/1-parse/read/style.js:[2m65:18[22m[39m
[90m [2m❯[22m read_style packages/svelte/src/compiler/phases/1-parse/read/style.js:[2m30:19[22m[39m
[90m [2m❯[22m element packages/svelte/src/compiler/phases/1-parse/state/element.js:[2m370:30[22m[39m
[90m [2m❯[22m new Parser packages/svelte/src/compiler/phases/1-parse/index.js:[2m126:12[22m[39m
[90m [2m❯[22m parse packages/svelte/src/compiler/phases/1-parse/index.js:[2m385:17[22m[39m
[90m [2m❯[22m compile packages/svelte/src/compiler/index.js:[2m51:21[22m[39m
[90m [2m❯[22m compile_directory packages/svelte/tests/helpers.js:[2m138:28[22m[39m
[90m [2m❯[22m packages/svelte/tests/css/test.ts:[2m55:8[22m[39m
[90m [2m❯[22m packages/svelte/tests/suite.ts:[2m48:51[22m[39m

[31m[2m⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯[22m[39m


[2m Test Files [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[90m (1)[39m
[2m   Start at [22m 16:15:10
[2m   Duration [22m 5.36s[2m (transform 3.20s, setup 0ms, import 4.09s, tests 27ms, environment 950ms)[22m
```

_Agent produced no repository diff._
