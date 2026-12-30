---
name: zod-v4
description: Use when writing, migrating, or fixing Zod v4 schemas, custom errors, stringbool env parsing, strict objects, records, or error formatting.
---

# Zod v4 Breaking Changes & Idioms

## Top-Level Formats & Unified Error Option

- Replace chained string formats with top-level helpers: `z.email()`, `z.uuid()`, `z.url()`.
- Replace removed v3 `invalid_type_error` / `required_error` / `message` options with the unified `error` parameter:
  ```ts
  z.email({ error: "Must be a valid email" });
  z.number({ error: "Expected a number" }).int().positive();
  ```

## Error Formatting & String Booleans

- Use `z.treeifyError(result.error)` instead of deprecated `.format()` and `.flatten()`.
- Use `z.stringbool()` for parsing environment/string booleans (`"true"`, `"false"`, `"1"`, `"0"`, `"yes"`, `"no"`).

## Strict Objects, Records & Overwrite

- Always pass two arguments to `z.record(keySchema, valueSchema)` (e.g., `z.record(z.string(), z.number())`).
- Use `z.strictObject({ ... })` to reject unknown keys.
- Use `.overwrite((val) => val.trim().toLowerCase())` for same-type normalization without widening to a ZodPipe.
