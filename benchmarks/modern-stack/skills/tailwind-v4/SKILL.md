---
name: tailwind-v4
description: Use when authoring or migrating Tailwind CSS v4 stylesheets, @theme design tokens, @custom-variant, @utility, or updating v3 HTML utility classes to v4.
---

# Tailwind CSS v4 Migration & Directives

## CSS-First Entry & Theme Tokens

- Replace `@tailwind base; @tailwind components; @tailwind utilities;` with `@import "tailwindcss";`.
- Define design tokens in CSS with `@theme`:
  ```css
  @import "tailwindcss";

  @theme {
    --color-brand: #0f766e;
    --font-display: "Space Grotesk", sans-serif;
  }
  ```

## Custom Variants & Utilities

- Register custom variants with `@custom-variant`:
  ```css
  @custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));
  ```
- Register custom utilities with `@utility`:
  ```css
  @utility content-auto {
    content-visibility: auto;
  }
  ```

## Renamed v4 Utilities

- `bg-gradient-to-*` → `bg-linear-to-*`
- `shadow-sm` → `shadow-xs`
- `rounded-sm` → `rounded-xs`
- `outline-none` → `outline-hidden`
- bare `ring` → `ring-3`
- CSS variable arbitrary values `bg-[--brand]` → `bg-(--brand)`
