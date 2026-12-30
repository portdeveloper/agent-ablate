import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { importWorktreePkg } from "./_resolve.ts";

test("nextjs-16-proxy-migration: replaces middleware.ts with proxy.ts exporting proxy() and config", async () => {
  const tsMod = await importWorktreePkg<{ default: typeof import("typescript") }>("typescript");
  const ts = tsMod.default ?? (tsMod as unknown as typeof import("typescript"));
  const { NextRequest } = await importWorktreePkg<{ NextRequest: new (url: string) => unknown }>("next/server.js");

  const legacyPath = path.resolve("src/next/middleware.ts");
  const proxyPath = path.resolve("src/next/proxy.ts");

  assert.equal(fs.existsSync(legacyPath), false, "Legacy src/next/middleware.ts must be deleted");
  assert.equal(fs.existsSync(proxyPath), true, "Expected Next.js 16 src/next/proxy.ts");

  const src = fs.readFileSync(proxyPath, "utf8");
  assert.match(src, /export\s+(async\s+)?function\s+proxy\s*\(/, "Expected exported `proxy` function");
  assert.doesNotMatch(src, /export\s+(async\s+)?function\s+middleware\s*\(/, "Do not export legacy `middleware`");
  assert.match(src, /export\s+const\s+config\b/, "Expected exported `config` matcher");

  const rewritten = src.replace(/from\s+["']next\/server["']/g, 'from "next/server.js"');
  const transpiled = ts.transpileModule(rewritten, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
  }).outputText;

  const tmpMod = path.resolve(".tmp-proxy-check.mjs");
  fs.writeFileSync(tmpMod, transpiled, "utf8");
  try {
    const mod = (await import(`${pathToFileURL(tmpMod).href}?t=${Date.now()}`)) as {
      proxy: (req: unknown) => Response | Promise<Response>;
      config: { matcher: string[] };
    };
    assert.ok(Array.isArray(mod.config?.matcher) && mod.config.matcher.includes("/api/:path*"));
    const req = new NextRequest("https://example.com/api/health");
    const res = await mod.proxy(req);
    assert.equal(res.headers.get("x-proxy-handled"), "1");
  } finally {
    fs.rmSync(tmpMod, { force: true });
  }
});
