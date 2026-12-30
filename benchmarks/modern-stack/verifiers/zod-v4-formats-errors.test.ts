import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { importWorktreeFile } from "./_resolve.ts";

test("zod-v4-formats-errors: uses Zod v4 top-level formats and unified error option", async () => {
  const src = fs.readFileSync(path.resolve("src/zod/user.ts"), "utf8");

  assert.match(src, /z\.uuid\s*\(/, "Expected Zod v4 top-level z.uuid()");
  assert.match(src, /z\.email\s*\(/, "Expected Zod v4 top-level z.email()");
  assert.doesNotMatch(src, /z\.string\s*\(\)[^;\n]*\.email\s*\(/, "Do not use deprecated z.string().email()");
  assert.doesNotMatch(src, /z\.string\s*\(\)[^;\n]*\.uuid\s*\(/, "Do not use deprecated z.string().uuid()");
  assert.doesNotMatch(
    src,
    /\b(invalid_type_error|required_error)\b/,
    "Do not use removed Zod v3 invalid_type_error / required_error options",
  );
  assert.match(src, /\berror\s*:/, "Expected Zod v4 unified `error:` option");

  const { userSchema } = await importWorktreeFile<{
    userSchema: { safeParse: (v: unknown) => { success: boolean; error?: { issues: { message: string }[] } } };
  }>("src/zod/user.ts");

  const valid = userSchema.safeParse({
    id: "550e8400-e29b-41d4-a716-446655440000",
    email: "dev@example.com",
    age: 25,
  });
  assert.equal(valid.success, true);

  const badEmail = userSchema.safeParse({
    id: "550e8400-e29b-41d4-a716-446655440000",
    email: "not-an-email",
    age: 25,
  });
  assert.equal(badEmail.success, false);
  assert.match(badEmail.error!.issues[0].message, /valid email/i);

  const badAge = userSchema.safeParse({
    id: "550e8400-e29b-41d4-a716-446655440000",
    email: "dev@example.com",
    age: "twenty",
  });
  assert.equal(badAge.success, false);
  assert.match(badAge.error!.issues[0].message, /number/i);
});
