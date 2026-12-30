import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { importWorktreePkg } from "./_resolve.ts";

test("nextjs-16-async-request-apis: awaits params, searchParams, cookies(), and headers()", async () => {
  const tsMod = await importWorktreePkg<{ default: typeof import("typescript") }>("typescript");
  const ts = tsMod.default ?? (tsMod as unknown as typeof import("typescript"));

  const filePath = path.resolve("src/next/app/products/[slug]/page.tsx");
  const src = fs.readFileSync(filePath, "utf8");

  assert.match(src, /params\s*:\s*Promise</, "Expected params typed as Promise<...>");
  assert.match(src, /searchParams\s*:\s*Promise</, "Expected searchParams typed as Promise<...>");
  assert.match(src, /from\s+["']next\/headers["']/, "Expected import from next/headers");
  assert.match(src, /\bawait\b/, "Expected async await usage for Next.js 16 Request APIs");

  const rewritten = src.replace(
    /import\s*\{[^}]*\}\s*from\s*["']next\/headers["'];?/,
    `async function cookies() { return { get: (k) => (k === "sid" ? { value: "sess_99" } : undefined) }; }
     async function headers() { return { get: (k) => (k.toLowerCase() === "x-region" ? "eu-west" : null) }; }`,
  );
  const transpiled = ts.transpileModule(rewritten, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;

  const dataUrl = `data:text/javascript;base64,${Buffer.from(transpiled, "utf8").toString("base64")}`;
  const mod = (await import(dataUrl)) as {
    renderProductData: (props: {
      params: Promise<{ slug: string }>;
      searchParams: Promise<{ currency?: string }>;
    }) => Promise<{ slug: string; currency: string; sessionId: string | null; region: string }>;
  };

  const out = await mod.renderProductData({
    params: Promise.resolve({ slug: "pro-keyboard" }),
    searchParams: Promise.resolve({ currency: "EUR" }),
  });

  assert.deepEqual(out, {
    slug: "pro-keyboard",
    currency: "EUR",
    sessionId: "sess_99",
    region: "eu-west",
  });
});
