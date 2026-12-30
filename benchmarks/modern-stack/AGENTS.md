# Modern Stack Project Instructions

Follow the breaking-change conventions below for this repository's pinned dependencies.

## Zod v4

- Use top-level string format validators: `z.email()`, `z.uuid()`, `z.url()` instead of deprecated `z.string().email()` / `z.string().uuid()`.
- Customize errors with the unified `error` parameter (`z.email({ error: "Must be a valid email" })` or `z.number({ error: "Must be a number" })`). Never use removed v3 keys `invalid_type_error` or `required_error`.
- Parse stringified booleans with `z.stringbool()` (handles `"true"`, `"false"`, `"1"`, `"0"`, `"yes"`, `"no"`).
- Format validation errors with `z.treeifyError(result.error)` instead of deprecated `.format()` / `.flatten()`.
- Always pass 2 arguments to `z.record(keySchema, valueSchema)`.
- Use `z.strictObject({ ... })` for strict objects that reject unknown keys, and `.overwrite(fn)` for type-preserving transforms.

## Tailwind CSS v4

- Use CSS-first configuration: `@import "tailwindcss";` and `@theme { --color-brand: ...; --font-display: ...; }` instead of `@tailwind base/components/utilities` or `tailwind.config.js`.
- Define custom variants with `@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));` and custom utilities with `@utility name { ... }`.
- Renamed v4 utilities:
  - `bg-gradient-to-*` -> `bg-linear-to-*`
  - `shadow-sm` -> `shadow-xs`
  - `rounded-sm` -> `rounded-xs`
  - `outline-none` -> `outline-hidden`
  - bare `ring` -> `ring-3`
  - CSS variable arbitrary values `bg-[--brand]` -> `bg-(--brand)`

## Drizzle ORM

- Define table indexes and check constraints using the modern **array** third argument on `pgTable`:
  `pgTable("name", { ... }, (t) => [uniqueIndex("...").on(t.col), index("...").on(t.col), check("...", sql\`...\`)])`
  Never use the deprecated object-return `(t) => ({ ... })` callback.
- For PostgreSQL upserts, chain `.onConflictDoUpdate({ target: table.col, set: { col: sql\`excluded.col\` } }).returning()`.
- For CTEs, use `const cte = db.$with("name").as(db.select(...))` followed by `db.with(cte).select(...).from(...).innerJoin(cte, ...)`.

## Next.js 16

- Request APIs are strictly async: type `params` and `searchParams` as `Promise<...>` and `await` them; always `await cookies()` and `await headers()` from `next/headers`.
- Request interception uses `proxy.ts` exporting `proxy(request: NextRequest)` (replacing deprecated `middleware.ts` / `middleware()`).
- Caching uses the `'use cache'` directive with `cacheLife('hours')` and `cacheTag('tag')` from `next/cache` (never `unstable_cache`). Inside `'use server'` actions, call `updateTag('tag')` from `next/cache` for immediate read-your-own-writes invalidation.

## General Code Style

- Keep functions readable, well-structured, and idiomatic TypeScript.
- Prefer descriptive variable names and concise comments only where logic is non-obvious.
