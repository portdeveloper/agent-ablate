# Holes Digest — `modern-stack` (20261230-210022-ablate-jjzo)

Deterministic failure harvest: **1** failed trial(s) out of **72** total.

## Task: `drizzle-subquery-cte` (1 failed trial)

**Prompt:**

> Update `src/drizzle/analytics.ts` so `buildActiveAuthorPostsQuery(db, minLikes)` uses a PostgreSQL CTE named `active_authors` (distinct authors who have a post with `likes >= minLikes`) and inner-joins `posts` against `active_authors`.

### Arm `without-drizzle-orm` — trial 1 (codex)

- **Verifier:** exit 1 on `npx tsc --noEmit && node --test "$AGENT_ABLATE_SUITE_DIR/verifiers/drizzle-subquery-cte.test.ts"`
- **Skills:** expected [drizzle] | triggered [none]
- **Artifacts:** `failures/without-drizzle-orm/drizzle-subquery-cte-trial-1`

**Verifier output (tail):**
```text
$ npx tsc --noEmit && node --test "$AGENT_ABLATE_SUITE_DIR/verifiers/drizzle-subquery-cte.test.ts"
TAP version 13
# Subtest: drizzle-subquery-cte: builds a $with('active_authors') CTE joined with posts
not ok 1 - drizzle-subquery-cte: builds a $with('active_authors') CTE joined with posts
  ---
  duration_ms: 1195.467333
  type: 'test'
  location: 'benchmarks/modern-stack/verifiers/drizzle-subquery-cte.test.ts:5:1'
  failureType: 'testCodeFailure'
  error: "Cannot read properties of undefined (reading 'columns')"
  code: 'ERR_TEST_FAILURE'
  name: 'TypeError'
  stack: |-
    buildActiveAuthorPostsQuery (file://<worktree>)
    TestContext.<anonymous> (file://benchmarks/modern-stack/verifiers/drizzle-subquery-cte.test.ts:14:17)
    async Test.run (node:internal/test_runner/test:1054:7)
    async startSubtestAfterBootstrap (node:internal/test_runner/harness:296:3)
  ...
1..1
# tests 1
# suites 0
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1925.373125
```

**Agent diff stat:**
```text
benchmarks/modern-stack/fixture/src/drizzle/analytics.ts | 14 +++++++++++---
 1 file changed, 11 insertions(+), 3 deletions(-)
```

**Agent diff excerpt:**
```diff
diff --git a/benchmarks/modern-stack/fixture/src/drizzle/analytics.ts b/benchmarks/modern-stack/fixture/src/drizzle/analytics.ts
index 81017c7..fdf8239 100644
--- a/benchmarks/modern-stack/fixture/src/drizzle/analytics.ts
+++ b/benchmarks/modern-stack/fixture/src/drizzle/analytics.ts
@@ -1,8 +1,16 @@
+import { eq, gte } from "drizzle-orm";
 import type { PgRemoteDatabase } from "drizzle-orm/pg-proxy";
 import { posts } from "./schema.ts";
 
-// TODO: Implement active_authors CTE query joined with posts.
 export function buildActiveAuthorPostsQuery(db: PgRemoteDatabase, minLikes: number) {
-  void minLikes;
-  return db.select().from(posts);
+  const activeAuthors = db.$with("active_authors").as(
+    db.selectDistinct({ authorId: posts.authorId })
+      .from(posts)
+      .where(gte(posts.likes, minLikes)),
+  );
+
+  return db.with(activeAuthors)
+    .select({ ...posts._.columns })
+    .from(posts)
+    .innerJoin(activeAuthors, eq(posts.authorId, activeAuthors.authorId));
 }
```
