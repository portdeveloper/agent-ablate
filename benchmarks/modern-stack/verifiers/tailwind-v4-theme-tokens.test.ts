import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { importWorktreePkg } from "./_resolve.ts";

test("tailwind-v4-theme-tokens: compiles @import tailwindcss + @theme tokens cleanly", async () => {
  const { compile } = await importWorktreePkg<{
    compile: (css: string, opts: { base: string; onDependency: () => void }) => Promise<{ build: (c: string[]) => string }>;
  }>("@tailwindcss/node");

  const cssPath = path.resolve("src/tailwind/theme.css");
  const css = fs.readFileSync(cssPath, "utf8");

  assert.match(css, /@import\s+["']tailwindcss["']\s*;/, "Expected CSS-first @import \"tailwindcss\";");
  assert.match(css, /@theme\s*\{/, "Expected Tailwind v4 @theme block");
  assert.doesNotMatch(css, /@tailwind\s+(base|components|utilities)/, "Remove legacy v3 @tailwind directives");

  const compiler = await compile(css, {
    base: path.dirname(cssPath),
    onDependency: () => {},
  });
  const built = compiler.build(["bg-brand", "font-display"]);

  assert.match(built, /--color-brand\s*:\s*#0f766e/i, "Expected --color-brand token");
  assert.match(built, /\.bg-brand\b/, "Expected generated .bg-brand utility");
  assert.match(built, /\.font-display\b/, "Expected generated .font-display utility");
  assert.match(built, /Space Grotesk/, "Expected --font-display Space Grotesk value");
});
