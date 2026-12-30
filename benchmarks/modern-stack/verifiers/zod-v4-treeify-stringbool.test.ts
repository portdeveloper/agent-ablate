import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { importWorktreeFile } from "./_resolve.ts";

test("zod-v4-treeify-stringbool: uses z.stringbool() and z.treeifyError()", async () => {
  const src = fs.readFileSync(path.resolve("src/zod/env.ts"), "utf8");
  assert.match(src, /z\.stringbool\s*\(/, "Expected Zod v4 z.stringbool()");
  assert.match(src, /z\.treeifyError\s*\(/, "Expected Zod v4 z.treeifyError()");
  assert.doesNotMatch(src, /\.format\s*\(/, "Do not use deprecated .format()");
  assert.doesNotMatch(src, /\.flatten\s*\(/, "Do not use deprecated .flatten()");

  const { parseEnv } = await importWorktreeFile<{
    parseEnv: (raw: Record<string, unknown>) => { ok: boolean; data?: unknown; tree?: unknown };
  }>("src/zod/env.ts");

  const okYes = parseEnv({ ENABLE_CACHE: "yes", PORT: "3000" });
  assert.equal(okYes.ok, true);
  assert.deepEqual(okYes.data, { ENABLE_CACHE: true, PORT: 3000 });

  const okFalse = parseEnv({ ENABLE_CACHE: "0", PORT: "8080" });
  assert.equal(okFalse.ok, true);
  assert.deepEqual(okFalse.data, { ENABLE_CACHE: false, PORT: 8080 });

  const bad = parseEnv({ ENABLE_CACHE: "maybe", PORT: "-5" });
  assert.equal(bad.ok, false);
  const tree = bad.tree as { properties?: Record<string, { errors?: string[] }> };
  assert.ok(tree && typeof tree === "object" && tree.properties, "Expected z.treeifyError() shape with properties");
  assert.ok((tree.properties.ENABLE_CACHE?.errors?.length ?? 0) > 0);
  assert.ok((tree.properties.PORT?.errors?.length ?? 0) > 0);
});
