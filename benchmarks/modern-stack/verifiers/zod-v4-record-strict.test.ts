import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { importWorktreeFile } from "./_resolve.ts";

test("zod-v4-record-strict: uses z.strictObject, 2-arg z.record, and .overwrite()", async () => {
  const src = fs.readFileSync(path.resolve("src/zod/config.ts"), "utf8");
  assert.match(src, /z\.strictObject\s*\(/, "Expected Zod v4 z.strictObject()");
  assert.match(src, /z\.record\s*\(\s*z\.string\s*\(\)\s*,/, "Expected 2-argument z.record(z.string(), ...)");
  assert.match(src, /\.overwrite\s*\(/, "Expected Zod v4 .overwrite()");

  const { serviceConfigSchema } = await importWorktreeFile<{
    serviceConfigSchema: { safeParse: (v: unknown) => { success: boolean; data?: { serviceName: string; limits: Record<string, number> } } };
  }>("src/zod/config.ts");

  const ok = serviceConfigSchema.safeParse({
    serviceName: "  Billing-API  ",
    limits: { rpm: 120, burst: 30 },
  });
  assert.equal(ok.success, true);
  assert.equal(ok.data!.serviceName, "billing-api");
  assert.deepEqual(ok.data!.limits, { rpm: 120, burst: 30 });

  const extra = serviceConfigSchema.safeParse({
    serviceName: "api",
    limits: { rpm: 10 },
    unknownField: true,
  });
  assert.equal(extra.success, false);

  const badLimit = serviceConfigSchema.safeParse({
    serviceName: "api",
    limits: { rpm: "fast" },
  });
  assert.equal(badLimit.success, false);
});
