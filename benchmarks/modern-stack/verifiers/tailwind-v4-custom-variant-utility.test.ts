import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { importWorktreePkg } from "./_resolve.ts";

test("tailwind-v4-custom-variant-utility: compiles @custom-variant dark and @utility content-auto", async () => {
  const { compile } = await importWorktreePkg<{
    compile: (css: string, opts: { base: string; onDependency: () => void }) => Promise<{ build: (c: string[]) => string }>;
  }>("@tailwindcss/node");

  const cssPath = path.resolve("src/tailwind/extensions.css");
  const css = fs.readFileSync(cssPath, "utf8");

  assert.match(css, /@custom-variant\s+dark\b/, "Expected Tailwind v4 @custom-variant dark");
  assert.match(css, /@utility\s+content-auto\b/, "Expected Tailwind v4 @utility content-auto");

  const compiler = await compile(css, {
    base: path.dirname(cssPath),
    onDependency: () => {},
  });
  const built = compiler.build(["dark:text-white", "content-auto"]);

  assert.match(built, /data-theme=["']?dark["']?/, "Expected data-theme=dark selector in compiled dark:text-white");
  assert.match(built, /\.content-auto\b/, "Expected .content-auto utility rule");
  assert.match(built, /content-visibility\s*:\s*auto/, "Expected content-visibility: auto");
});
