import assert from "node:assert/strict";
import test from "node:test";
import { importWorktreeFile, importWorktreePkg } from "./_resolve.ts";

test("drizzle-upsert-returning: compiles PostgreSQL ON CONFLICT DO UPDATE ... RETURNING query", async () => {
  const { drizzle } = await importWorktreePkg<{
    drizzle: (cb: () => Promise<{ rows: unknown[] }>) => unknown;
  }>("drizzle-orm/pg-proxy");
  const { buildUpsertUserQuery } = await importWorktreeFile<{
    buildUpsertUserQuery: (db: unknown, input: { email: string; name: string }) => { toSQL: () => { sql: string; params: unknown[] } };
  }>("src/drizzle/queries.ts");

  const db = drizzle(async () => ({ rows: [] }));
  const query = buildUpsertUserQuery(db, {
    email: "alice@example.com",
    name: "Alice Updated",
  });

  const { sql, params } = query.toSQL();
  assert.match(sql, /insert into "users"/i);
  assert.match(sql, /on conflict\s*\("email"\)\s*do update set/i, `Expected ON CONFLICT ("email") DO UPDATE SET, got: ${sql}`);
  assert.match(sql, /"name"\s*=\s*excluded\."?name"?/i, `Expected name = excluded.name, got: ${sql}`);
  assert.match(sql, /returning/i, `Expected RETURNING clause, got: ${sql}`);
  assert.ok(params.includes("alice@example.com"));
  assert.ok(params.includes("Alice Updated"));
});
