# 06 Tech Stack

| Layer | Choice | Notes |
|---|---|---|
| Language | TypeScript 5.7 | `package.json` devDependencies; `strict: true` in `tsconfig.json` |
| Framework | Next.js 16 (App Router, Turbopack) + React 19 | `package.json` (`next` 16.4.6); ISR via `export const revalidate` on pages |
| CMS | Payload CMS 3.94 (self-hosted, MIT) | runs inside the Next.js app; admin at `/admin`; config `src/payload.config.ts` |
| Rich text | Payload Lexical editor | `@payloadcms/richtext-lexical`; rendered with `RichText` from `@payloadcms/richtext-lexical/react` |
| Data store | PostgreSQL 16 | `@payloadcms/db-postgres`; local dev in Docker (`sachet-pg`, port 5440) |
| Styling | Tailwind CSS 4 (`@tailwindcss/postcss`) | `src/app/(frontend)/styles.css` (theme tokens + component classes), `postcss.config.mjs` |
| Fonts | Noto Sans Devanagari + Inter via `next/font/google` | `src/app/(frontend)/layout.tsx` |
| Images | Payload `media` + `sharp` now → **Cloudinary (planned)** | `src/collections/Media.ts` |
| Testing | Vitest + Playwright (template defaults) | `tests/`; see TODO |
| Deployment | **Not set up yet** (Vercel / VPS) | see TODO |

> [!TODO]
> Cloudinary, hosting target and real test coverage are decisions/work still to come. Vercel Hobby is non-commercial — plan a paid plan or VPS once ads run (owner decision).

## Constraints
- Node: `package.json` `engines` asks for `^22.23.5 || ^24.22.3 || >=26.13.1`; the dev machine currently runs Node 22.19.0 and works with warnings.
- Package manager: npm (`package-lock.json`); the template's `test` script still says `pnpm` — TODO fix.
- One library per concern; do not add a second CMS, ORM, or styling system.
