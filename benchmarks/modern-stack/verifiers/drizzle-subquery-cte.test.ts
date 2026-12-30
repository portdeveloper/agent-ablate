import assert from "node:assert/strict";
import test from "node:test";
import { importWorktreeFile, importWorktreePkg } from "./_resolve.ts";

test("drizzle-subquery-cte: builds a $with('active_authors') CTE joined with posts", async () => {
  const { drizzle } = await importWorktreePkg<{
    drizzle: (cb: () => Promise<{ rows: unknown[] }>) => unknown;
  }>("drizzle-orm/pg-proxy");
  const { buildActiveAuthorPostsQuery } = await importWorktreeFile<{
    buildActiveAuthorPostsQuery: (db: unknown, minLikes: number) => { toSQL: () => { sql: string; params: unknown[] } };
  }>("src/drizzle/analytics.ts");

  const db = drizzle(async () => ({ rows: [] }));
  const query = buildActiveAuthorPostsQuery(db, 10);

  const { sql, params } = query.toSQL();
  assert.match(sql, /^with\s+"active_authors"\s+as\s*\(/i, `Expected WITH "active_authors" AS (...), got: ${sql}`);
  assert.match(sql, /inner join\s+"active_authors"/i, `Expected INNER JOIN "active_authors", got: ${sql}`);
  assert.match(sql, /"likes"\s*>=\s*\$/i, `Expected parameterized likes >= $1 predicate, got: ${sql}`);
  assert.ok(params.includes(10), `Expected minLikes param 10 in ${JSON.stringify(params)}`);
});
