# Holes Digest — `real-sveltejs-svelte` (20261230-211259-ablate-7v35)

Deterministic failure harvest: **6** failed trial(s) out of **18** total.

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

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m<worktree>

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[33m 363[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[33m 304[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (hydrate)[39m[32m 56[2mms[22m[39m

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
[2m   Start at [22m 21:15:35
[2m   Duration [22m 18.64s[2m (transform 60.76s, setup 0ms, import 71.83s, tests 363ms, environment 5.22s)[22m
```

**Agent diff stat:**
```text
.changeset/fix-whitespace-character-references.md         |  5 +++++
 .../phases/3-transform/client/visitors/RegularElement.js  |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js  | 12 +++++++-----
 packages/svelte/src/compiler/phases/patterns.js           |  4 ++++
 .../samples/whitespace-character-references/_config.js    | 15 +++++++++++++++
 .../samples/whitespace-character-references/main.svelte   |  1 +
 6 files changed, 33 insertions(+), 6 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/fix-whitespace-character-references.md b/.changeset/fix-whitespace-character-references.md
new file mode 100644
index 00000000..07984b17
--- /dev/null
+++ b/.changeset/fix-whitespace-character-references.md
@@ -0,0 +1,5 @@
+---
+'svelte': patch
+---
+
+fix: normalize whitespace character references in client templates and preserve style contents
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
index d0aefd5f..0aae5366 100644
--- a/packages/svelte/src/compiler/phases/3-transform/utils.js
+++ b/packages/svelte/src/compiler/phases/3-transform/utils.js
@@ -3,8 +3,10 @@
 /** @import { Node, Expression, CallExpression, MemberExpression } from 'estree' */
 import {
 	regex_ends_with_whitespaces,
+	regex_ends_with_whitespace_source,
 	regex_not_whitespace,
-	regex_starts_with_whitespaces
+	regex_starts_with_whitespaces,
+	regex_starts_with_whitespace_source
 } from '../patterns.js';
 import * as e from '../../errors.js';
 import { walk } from 'zimmerframe';
@@ -244,7 +246,7 @@ export function clean_nodes(
 		}
 
 		if (first?.type === 'Text') {
-			first.raw = first.raw.replace(regex_starts_with_whitespaces, '');
+			first.raw = first.raw.replace(regex_starts_with_whitespace_source, '');
 			first.data = first.data.replace(regex_starts_with_whitespaces, '');
 		}
 
@@ -257,7 +259,7 @@ export function clean_nodes(
 		}
 
 		if (last?.type === 'Text') {
-			last.raw = last.raw.replace(regex_ends_with_whitespaces, '');
+			last.raw = last.raw.replace(regex_ends_with_whitespace_source, '');
 			last.data = last.data.replace(regex_ends_with_whitespaces, '');
 		}
 
@@ -294,13 +296,13 @@ export function clean_nodes(
 						prev_is_text_ending_with_whitespace ? '' : ' '
 					);
 					node.raw = node.raw.replace(
-						regex_starts_with_whitespaces,
+						regex_starts_with_whitespace_source,
 						prev_is_text_ending_with_whitespace ? '' : ' '
 					);
 				}
 				if (next?.type !== 'ExpressionTag') {
 					node.data = node.data.replace(regex_ends_with_whitespaces, ' ');
-					node.raw = node.raw.replace(regex_ends_with_whitespaces, ' ');
+					node.raw = node.raw.replace(regex_ends_with_whitespace_source, ' ');
 				}
 				if (node.data && (node.data !== ' ' || !can_remove_entirely)) {
 					tr
... (truncated 2701 chars; see full git.diff)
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

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m<worktree>

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 51[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 43[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (hydrate)[39m[32m 7[2mms[22m[39m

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
[2m   Start at [22m 21:20:29
[2m   Duration [22m 2.90s[2m (transform 9.78s, setup 0ms, import 12.34s, tests 51ms, environment 1.30s)[22m
```

**Agent diff stat:**
```text
.changeset/fix-entity-whitespace.md                        |  5 +++++
 .../phases/3-transform/client/visitors/RegularElement.js   |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js   | 12 +++++++-----
 packages/svelte/src/compiler/phases/patterns.js            |  5 +++++
 .../samples/entity-whitespace-trim/_config.js              | 14 ++++++++++++++
 .../samples/entity-whitespace-trim/main.svelte             |  9 +++++++++
 6 files changed, 41 insertions(+), 6 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/fix-entity-whitespace.md b/.changeset/fix-entity-whitespace.md
new file mode 100644
index 00000000..55f5dbb2
--- /dev/null
+++ b/.changeset/fix-entity-whitespace.md
@@ -0,0 +1,5 @@
+---
+'svelte': patch
+---
+
+fix: normalize whitespace character references consistently in client templates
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
diff --git a/packages/svelte/src/compiler/phases/pa
... (truncated 2574 chars; see full git.diff)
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

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m<worktree>

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 50[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 42[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (hydrate)[39m[32m 7[2mms[22m[39m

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
[2m   Start at [22m 21:22:27
[2m   Duration [22m 3.14s[2m (transform 10.52s, setup 0ms, import 13.15s, tests 50ms, environment 1.76s)[22m
```

**Agent diff stat:**
```text
.../phases/3-transform/client/visitors/RegularElement.js     |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js     | 10 ++++++----
 packages/svelte/src/compiler/phases/patterns.js              |  5 +++++
 .../samples/whitespace-character-references/_config.js       | 12 ++++++++++++
 .../samples/whitespace-character-references/main.svelte      | 11 +++++++++++
 5 files changed, 35 insertions(+), 5 deletions(-)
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
index d0aefd5f..007a07c6 100644
--- a/packages/svelte/src/compiler/phases/3-transform/utils.js
+++ b/packages/svelte/src/compiler/phases/3-transform/utils.js
@@ -2,8 +2,10 @@
 /** @import { AST, Binding, Namespace, ValidatedCompileOptions } from '#compiler' */
 /** @import { Node, Expression, CallExpression, MemberExpression } from 'estree' */
 import {
+	regex_ends_with_raw_whitespaces,
 	regex_ends_with_whitespaces,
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
index 065b2009..c673f219 100644
--- a/packages/svelte/src/compiler/phases/patterns.js
+++ b/packages/svelte/src/compiler/phases/patterns.js
@@ -4,6 +4,11 @@ export const regex_starts_with_whitespace = /^\s/;
 export const regex_starts_wit
... (truncated 2290 chars; see full git.diff)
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

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m<worktree>

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 62[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 48[2mms[22m[39m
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
[2m   Start at [22m 21:23:47
[2m   Duration [22m 4.76s[2m (transform 16.10s, setup 0ms, import 19.64s, tests 62ms, environment 2.99s)[22m
```

**Agent diff stat:**
```text
.changeset/fix-entity-whitespace.md                          |  5 +++++
 .../phases/3-transform/client/visitors/RegularElement.js     |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js     | 12 +++++++-----
 packages/svelte/src/compiler/phases/patterns.js              |  5 +++++
 4 files changed, 18 insertions(+), 6 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/fix-entity-whitespace.md b/.changeset/fix-entity-whitespace.md
new file mode 100644
index 00000000..07984b17
--- /dev/null
+++ b/.changeset/fix-entity-whitespace.md
@@ -0,0 +1,5 @@
+---
+'svelte': patch
+---
+
+fix: normalize whitespace character references in client templates and preserve style contents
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
... (truncated 1092 chars; see full git.diff)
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

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m<worktree>

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 157[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 133[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (hydrate)[39m[32m 21[2mms[22m[39m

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
[2m   Start at [22m 21:25:46
[2m   Duration [22m 8.89s[2m (transform 34.14s, setup 0ms, import 40.42s, tests 157ms, environment 2.73s)[22m
```

**Agent diff stat:**
```text
.changeset/fix-entity-whitespace.md                         |  5 +++++
 .../phases/3-transform/client/visitors/RegularElement.js    |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js    | 12 +++++++-----
 packages/svelte/src/compiler/phases/patterns.js             |  6 ++++++
 .../runtime-runes/samples/entity-whitespace-trim/_config.js | 13 +++++++++++++
 .../samples/entity-whitespace-trim/main.svelte              | 10 ++++++++++
 6 files changed, 42 insertions(+), 6 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/fix-entity-whitespace.md b/.changeset/fix-entity-whitespace.md
new file mode 100644
index 00000000..e34998fe
--- /dev/null
+++ b/.changeset/fix-entity-whitespace.md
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
diff --git a/packages/svelte/src/compiler/phases/patterns.js b/p
... (truncated 2519 chars; see full git.diff)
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

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m<worktree>

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 95[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 83[2mms[22m[39m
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
[2m   Start at [22m 21:27:57
[2m   Duration [22m 8.53s[2m (transform 31.14s, setup 0ms, import 37.44s, tests 95ms, environment 3.94s)[22m
```

**Agent diff stat:**
```text
.changeset/fix-character-reference-whitespace.md          |  5 +++++
 .../phases/3-transform/client/visitors/RegularElement.js  |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js  | 12 +++++++-----
 packages/svelte/src/compiler/phases/patterns.js           |  5 +++++
 .../samples/whitespace-entities-trim/_config.js           | 15 +++++++++++++++
 .../samples/whitespace-entities-trim/main.svelte          |  2 ++
 6 files changed, 35 insertions(+), 6 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/fix-character-reference-whitespace.md b/.changeset/fix-character-reference-whitespace.md
new file mode 100644
index 00000000..257372ce
--- /dev/null
+++ b/.changeset/fix-character-reference-whitespace.md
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
diff --git a/pack
... (truncated 2616 chars; see full git.diff)
```
