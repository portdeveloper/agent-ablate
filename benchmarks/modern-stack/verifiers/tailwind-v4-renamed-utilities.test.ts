import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { importWorktreePkg } from "./_resolve.ts";

test("tailwind-v4-renamed-utilities: migrates v3 classes to Tailwind v4 canonical utilities", async () => {
  const { compile } = await importWorktreePkg<{
    compile: (css: string, opts: { base: string; onDependency: () => void }) => Promise<{ build: (c: string[]) => string }>;
  }>("@tailwindcss/node");

  const html = fs.readFileSync(path.resolve("src/tailwind/card.html"), "utf8");

  const forbidden = ["bg-gradient-to-r", "shadow-sm", "rounded-sm", "outline-none", "bg-[--brand]"];
  for (const legacy of forbidden) {
    assert.ok(!html.includes(legacy), `Legacy v3 class "${legacy}" must be migrated`);
  }
  assert.ok(!/\bring\b(?!-)/.test(html), 'Legacy v3 bare "ring" must be migrated to "ring-3"');

  const required = ["bg-linear-to-r", "shadow-xs", "rounded-xs", "outline-hidden", "ring-3", "bg-(--brand)"];
  for (const v4Class of required) {
    assert.ok(html.includes(v4Class), `Expected Tailwind v4 utility "${v4Class}"`);
  }

  const compiler = await compile('@import "tailwindcss";', {
    base: path.resolve("src/tailwind"),
    onDependency: () => {},
  });
  const built = compiler.build(required);
  assert.match(built, /linear-gradient/);
  assert.match(built, /var\(--brand\)/);
  assert.match(built, /3px/);
});
