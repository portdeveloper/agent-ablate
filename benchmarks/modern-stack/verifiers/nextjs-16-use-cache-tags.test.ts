import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

test("nextjs-16-use-cache-tags: uses 'use cache', cacheLife, cacheTag, and updateTag from next/cache", () => {
  const filePath = path.resolve("src/next/lib/catalog.ts");
  const src = fs.readFileSync(filePath, "utf8");

  assert.match(src, /["']use cache["']/, "Expected Next.js 16 `'use cache'` directive inside getCatalog");
  assert.match(src, /from\s+["']next\/cache["']/, "Expected imports from next/cache");
  assert.match(src, /\bcacheLife\s*\(\s*["']hours["']\s*\)/, "Expected cacheLife('hours')");
  assert.match(src, /\bcacheTag\s*\(\s*["']catalog["']\s*\)/, "Expected cacheTag('catalog')");
  assert.match(src, /\bupdateTag\s*\(\s*["']catalog["']\s*\)/, "Expected Next.js 16 updateTag('catalog') in refreshCatalog");
  assert.doesNotMatch(src, /\bunstable_cache\s*\(/, "Do not use deprecated unstable_cache()");
  assert.match(src, /["']use server["']/, "Expected `'use server'` directive for refreshCatalog server action");
});
