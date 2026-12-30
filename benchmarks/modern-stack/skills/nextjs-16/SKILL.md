---
name: nextjs-16
description: Use when building or migrating Next.js 16 App Router pages, async params/searchParams/cookies/headers, proxy.ts request interception, or 'use cache' with cacheLife, cacheTag, and updateTag.
---

# Next.js 16 Breaking Changes & Conventions

## Async Request APIs

- `params` and `searchParams` are `Promise`s—always type them as `Promise<...>` and `await` them.
- `cookies()` and `headers()` from `next/headers` are strictly async—always `await cookies()` and `await headers()`.

## Request Proxy (`proxy.ts`)

- Next.js 16 replaces `middleware.ts` with `proxy.ts`.
- Delete `middleware.ts` and export `proxy(request: NextRequest)` plus `export const config = { matcher: [...] }` from `proxy.ts`.

## Cache Components (`'use cache'` & `updateTag`)

- Add `'use cache'` inside cached async functions and call `cacheLife('hours')` and `cacheTag('catalog')` imported from `next/cache` (never `unstable_cache`).
- In Server Actions (`'use server'`), call `updateTag('catalog')` from `next/cache` for immediate tag invalidation.
