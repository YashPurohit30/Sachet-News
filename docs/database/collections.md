# Database — Collections

## Overview
PostgreSQL through Payload's Drizzle adapter. Tables are generated from the collection configs in `src/collections/` and `src/globals/`; types are in `src/payload-types.ts` (regenerate with `npm run generate:types`).

**Connection:** `DATABASE_URL` → `src/payload.config.ts` (`postgresAdapter`)
**Access posture:** read/write through Payload only; public reads limited to published docs (`src/access.ts`).

---

## Collection: `articles` (`src/collections/Articles.ts`)
**Role:** every story. `type` = `article` | `live`. Drafts + versions + scheduled publish enabled (`_status`, `_articles_v` tables).

| Field | Type | Notes |
|---|---|---|
| `title`, `summary` | text / textarea | Hindi headline + dek |
| `slug` | text, unique | English lowercase, validated (`src/fields/slug.ts`) |
| `category` | → `categories` | required; forms the URL `/{category.slug}/{slug}` |
| `author` | → `authors` | required |
| `body` / `liveIntro` | richText (Lexical) | `body` for articles, `liveIntro` for live |
| `liveUpdates[]` | array | `postedAt`, `text`, optional `image` (live only) |
| `heroImage`, `ogImage` | → `media` | |
| `sources[]`, `corrections[]` | arrays | shown on the page |
| `editedBy` | rel → authors | optional "Edited by" in byline + `editor` in JSON-LD |
| `titleEn` | text | English headline → `alternativeHeadline` (SEO) |
| `tags[]` | text[] | internal keywords → JSON-LD `keywords`; NO public tag pages |
| `factCheck{claim,claimant,rating}` | group | box on page + `ClaimReview` JSON-LD, only when claim + verdict are filled |
| `videoUrl` | text | YouTube link → lazy `youtube-nocookie` embed |
| `contentLabel` | select | staff / agency / opinion / sponsored / ugc |
| `featured`, `breaking`, `trending` | checkbox | placement flags |
| `publishedAt` | date | stamped on first publish, never changed |
| `modifiedAt` / `markUpdated` | date / checkbox | public "updated" time only changes when box ticked |
| `metaTitle` (≤60), `metaDescription` (≤160), `noindex` | SEO | |

## Collection: `categories`
`name` (Hindi), `slug`, `order`, `group` (state / national / other), `intro`, `metaTitle`, `metaDescription`, `showOnHome`.

## Collection: `authors`
`name`, `slug`, `role`, `photo`, `bio` (required, real), `social[]`, `isDesk` (desk byline → Organization author, no profile page in sitemap).

## Collection: `pages`
`title`, `slug`, `content` (Lexical); drafts enabled. Public URL `/page/{slug}`.

## Collection: `media`
Upload (images only) with sizes `thumb` 400×225, `card` 800×450, `hero` 1200×675; `alt` and `credit` required.

## Collection: `users`
Payload auth; `role` = admin / editor / reporter.

## Global: `site-settings`
`siteName`, `tagline`, `homeSections.*` toggles, `rates[]`, `social.*`, `organization.*` (publisher identity, logo).

---

## Cross-System References
None. Cloudinary / external storage is not wired yet (see [06-tech-stack.md](../06-tech-stack.md)).


## Other collections added 2026-12-05
- `web-stories` (slides 3–20), `horoscopes` (one doc/day, 12 signs), `subscribers` (newsletter emails, admin/editor read only), `redirects` (301/302 manager, plugin) – see `docs/20-deployment.md` for migrations/backup.
