import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { importWorktreeFile, importWorktreePkg } from "./_resolve.ts";

test("drizzle-pgtable-array-indexes: defines indexes and check constraint using modern array 3rd-arg syntax", async () => {
  const src = fs.readFileSync(path.resolve("src/drizzle/schema.ts"), "utf8");

  assert.doesNotMatch(
    src,
    /\(\s*\w+\s*\)\s*=>\s*\(\s*\{/,
    "Do not use deprecated Drizzle object-return 3rd argument `(t) => ({ ... })`; use array `(t) => [...]`",
  );
  assert.match(src, /\(\s*\w+\s*\)\s*=>\s*\[/, "Expected modern Drizzle array 3rd-argument syntax `(t) => [...]`");

  const { getTableConfig } = await importWorktreePkg<{
    getTableConfig: (t: unknown) => {
      indexes: { config: { name?: string; unique?: boolean } }[];
      checks: { name?: string }[];
    };
  }>("drizzle-orm/pg-core");
  const { posts, users } = await importWorktreeFile("src/drizzle/schema.ts");

  const usersCfg = getTableConfig(users);
  const emailUnique = usersCfg.indexes.find((idx) => idx.config.unique === true);
  assert.ok(emailUnique, "Expected a uniqueIndex on users.email");
  assert.equal(emailUnique.config.name, "users_email_idx");

  const postsCfg = getTableConfig(posts);
  const authorIdx = postsCfg.indexes.find((idx) => idx.config.name === "posts_author_idx");
  assert.ok(authorIdx, "Expected index named posts_author_idx on posts.authorId");

  const likesCheck = postsCfg.checks.find((c) => c.name === "posts_likes_non_negative");
  assert.ok(likesCheck, "Expected check constraint named posts_likes_non_negative on posts");
});
