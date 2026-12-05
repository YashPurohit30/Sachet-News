# Sachet News (सचेत न्यूज़) — agent quick reference

Hindi-first news site: Next.js 16 + Payload CMS 3 + PostgreSQL. Docs in `docs/` are the source of truth; start with `docs/AGENTS.md`.

1. Read `docs/AGENTS.md` before changing code; update the matching doc in the same change.
2. Content goes through Payload collections (`src/collections/`); run `npm run generate:types` after changing them.
3. Public URLs are `/{category}/{slug}` — never change a published slug without a 301.
4. SEO is a requirement, not a nice-to-have: canonical, schema (visible content only), real dates, sitemap entries (`docs/14-performance.md`).
5. The site stays `noindex` until `ALLOW_INDEXING=true` at launch.
6. Sample content must be marked "(नमूना)" and never passed off as real news.
7. Never commit `.env` or secrets. Mobile-first (375 px), Hindi line-height ≥ 1.65.
8. Run `python .claude/skills/ai-docs/scripts/verify_docs.py .` after editing docs.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
