# Holes Digest — `real-sveltejs-svelte` (20261230-210445-run-6g0z)

Deterministic failure harvest: **3** failed trial(s) out of **20** total.

## Task: `svelte-html-entity-whitespace-trim` (3 failed trials)

**Prompt:**

> Bug report: In Svelte's template whitespace normalization (`clean_nodes` in `packages/svelte/src/compiler/phases/3-transform/utils.js` and `packages/svelte/src/compiler/phases/patterns.js`), `data` (decoded) and `raw` (source) are both trimmed with `[ \t\r\n]` patterns. When whitespace is written as HTML character references (e.g. `&#32;`, `&#x20;`, `&Tab;`, `&NewLine;`, with/without leading zeros or semicolons, without matching longer codes like `&#325;`), `data` is trimmed/collapsed (matching SSR) while `raw` is left untouched in client HTML templates (e.g. `<span>&#32;Hello,&#32;</span>` renders `' Hello, '` on client mount instead of `'Hello,'`). Also, client `RegularElement` handling (`packages/svelte/src/compiler/phases/3-transform/client/visitors/RegularElement.js`) should not trim/clean text inside lowercase `<style>` elements (matching `<script>` and SSR).
> Fix client template whitespace trimming for character references while preserving `<style>` text and `&nbsp;`.

### Arm `agents-md-claude` — trial 1 (claude:claude-opus-5-6)

- **Verifier:** exit 1 on `set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts`
- **Artifacts:** `failures/agents-md/svelte-html-entity-whitespace-trim-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m<worktree>

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 76[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 65[2mms[22m[39m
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
[2m   Start at [22m 21:20:24
[2m   Duration [22m 2.79s[2m (transform 8.79s, setup 0ms, import 11.20s, tests 76ms, environment 1.78s)[22m
```

**Agent diff stat:**
```text
.changeset/quiet-spaces-trim.md                                |  5 +++++
 .../phases/3-transform/client/visitors/RegularElement.js       |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js       | 10 ++++++----
 packages/svelte/src/compiler/phases/patterns.js                | 10 ++++++++++
 4 files changed, 22 insertions(+), 5 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/quiet-spaces-trim.md b/.changeset/quiet-spaces-trim.md
new file mode 100644
index 00000000..38f53d87
--- /dev/null
+++ b/.changeset/quiet-spaces-trim.md
@@ -0,0 +1,5 @@
+---
+'svelte': patch
+---
+
+fix: trim whitespace written as character references in client templates, and preserve text inside nested `<style>` elements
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
d
... (truncated 1402 chars; see full git.diff)
```

### Arm `baseline-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts`
- **Artifacts:** `failures/baseline/svelte-html-entity-whitespace-trim-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m<worktree>

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 119[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 105[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (hydrate)[39m[32m 11[2mms[22m[39m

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
[2m   Start at [22m 21:08:53
[2m   Duration [22m 10.41s[2m (transform 37.64s, setup 0ms, import 45.29s, tests 119ms, environment 4.88s)[22m
```

**Agent diff stat:**
```text
.../phases/3-transform/client/visitors/RegularElement.js     |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js     | 12 +++++++-----
 packages/svelte/src/compiler/phases/patterns.js              |  6 ++++++
 .../samples/whitespace-character-references/_config.js       | 11 +++++++++++
 .../samples/whitespace-character-references/main.svelte      |  7 +++++++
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
index 065b2009..dbd9af9b 100644
--- a/packages/svelte/src/compiler/phases/patterns.js
+++ b/packages/svelte/src/compiler/phases/patterns.js
@@ -4,6 +4,12 @@ export const regex_starts_with_whitespace = /^\s/;
 export const regex_starts_with_whitespaces = /
... (truncated 2407 chars; see full git.diff)
```

### Arm `agents-md-codex` — trial 1 (codex)

- **Verifier:** exit 1 on `set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts`
- **Artifacts:** `failures/agents-md/svelte-html-entity-whitespace-trim-trial-1`

**Verifier output (tail):**
```text
$ set -e
trap 'rm -rf packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim' EXIT
git archive 9c010fdc packages/svelte/tests/runtime-runes/samples/html-entity-whitespace-trim | tar -x
FILTER=html-entity-whitespace-trim ./node_modules/.bin/vitest run packages/svelte/tests/runtime-runes/test.ts

[1m[30m[46m RUN [49m[39m[22m [36mv4.1.11 [39m[90m<worktree>

 [31m❯[39m [30m[43m runtime-runes (3/4) [49m[39m packages/svelte/tests/runtime-runes/test.ts [2m([22m[2m2 tests[22m[2m | [22m[31m2 failed[39m[2m)[22m[32m 134[2mms[22m[39m
[31m   [31m×[31m html-entity-whitespace-trim (dom)[39m[32m 108[2mms[22m[39m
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
[2m   Start at [22m 21:14:32
[2m   Duration [22m 7.05s[2m (transform 23.49s, setup 0ms, import 28.50s, tests 134ms, environment 4.37s)[22m
```

**Agent diff stat:**
```text
.changeset/tidy-entity-whitespace.md                     |  5 +++++
 .../phases/3-transform/client/visitors/RegularElement.js |  2 +-
 packages/svelte/src/compiler/phases/3-transform/utils.js | 10 ++++++----
 packages/svelte/src/compiler/phases/patterns.js          |  5 +++++
 .../samples/html-entity-whitespace/_config.js            | 16 ++++++++++++++++
 .../samples/html-entity-whitespace/main.svelte           |  1 +
 6 files changed, 34 insertions(+), 5 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/.changeset/tidy-entity-whitespace.md b/.changeset/tidy-entity-whitespace.md
new file mode 100644
index 00000000..e34998fe
--- /dev/null
+++ b/.changeset/tidy-entity-whitespace.md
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
diff --git a/packages/svelte/src/compiler/ph
... (truncated 2636 chars; see full git.diff)
```
