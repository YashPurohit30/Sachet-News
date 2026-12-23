# AI Agent Guidelines (Sachet News)

Rules and heuristics for AI coding agents working in the `sachet-news-web` repository.
Read this carefully before generating or modifying any code. These rules override
default agent behavior.

> This is the **project-specific** rulebook. The repo-root `AGENTS.md` is the short
> universal version; this file is where the sharp, product-specific constraints live.

## 1. Architecture / Integration Phase

The CMS and SEO layer are real (Payload + Postgres). The visual design is still being ported from the demo repo (index.html).

- Pages MAY read content only through the Payload Local API via `getPayloadClient()` in `src/lib/site.ts`.
- Sample content is only created by `scripts/seed.mjs`, is marked "(नमूना)", and must never be presented as real news.
- The HTML demo (separate repo) must stay `noindex`; this app is noindex until `ALLOW_INDEXING=true`.
- **Do NOT** write raw DB queries or hit external endpoints directly from UI components.
  Always go through the API layer.

## 2. Server vs Client Boundaries

- Default to Server Components; use client components only for hooks/interactivity/events.
- Payload's routes under `src/app/(payload)/` are generated; do not hand-edit them. Server-only access goes through `src/lib/site.ts`.
- **NEVER** import server-only clients (DB pools, admin tokens) into client components —
  it leaks secrets (`DATABASE_URL`, `PAYLOAD_SECRET`) into the browser bundle.

## 3. Tech Stack Restrictions

- **Styling:** Tailwind CSS 4 utilities + the tokens/component classes in `src/app/(frontend)/styles.css`. No other styling system; colours come from the theme tokens, not hard-coded hex.
- **Icons:** none chosen yet (inline SVG in the demo). Pick one library before adding icons.
- **Charts:** not used.
- **Animations:** CSS only; respect `prefers-reduced-motion`.
<!-- One approved library per concern. Adding a second is a review-blocking change. -->

## 4. ID Handling & Cross-System References

- Database `id` (numeric, Postgres): used for relationships (`article.category`, `article.author`).
- `slug`: English, lowercase, unique, **immutable after publishing** — it is the public URL (`/{category.slug}/{article.slug}`). Changing a live slug requires a 301 redirect.

Never assume an ID is universally available. Pass the specific ID type each data source needs.

## 5. Fallback & Graceful Degradation

- Empty lists render a Hindi empty-state message instead of failing (see `src/app/(frontend)/page.tsx`).
- Missing/unpublished content returns 404 via `notFound()`; a story under the wrong category redirects (308) to the canonical URL.

> [!TODO]
> No fallback yet if the database is down (layout queries categories on every render). Decide on an error page / cached shell.

## 6. SEO rules (from the client's SEO & Google guidelines)
- Every indexable page: one H1, self-referencing canonical, accurate dates (`publishedAt` never edited; `modifiedAt` only via "Significant update").
- Schema only for content visible on the page; no fake authors, ratings or dates. Author pages need real bios.
- No thin pages: no empty tag/author/category pages in the sitemap; topic pages (`/topic/<tag>`) are noindex and out of the sitemap below `TOPIC_MIN_STORIES` (3) stories and 404 with none; no keyword doorway pages.
- Links must be real `<a href>`; pagination must be crawlable. Never block CSS/JS/images in robots.txt.
- Full list and what is built: [14-performance.md](14-performance.md).

## 7. Modifying Documentation

If you learn something new about infrastructure, or change an API/data contract, you
**must** update the corresponding file in `docs/api/`, `docs/database/`, `docs/modules/`,
or `docs/current-infrastructure/` in the same change. The docs are the source of truth.
