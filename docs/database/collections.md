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
| `category` | → `categories` | required ("Primary category"); forms the URL `/{category.slug}/{slug}`; the form's choice list leaves out categories with `showInMenu` off, except the one the story already has |
| `additionalCategories[]` | → `categories` (hasMany, `articles_rels`) | story also listed on those category pages and home blocks; JSON-LD `articleSection` becomes an array; canonical stays primary |
| `author` | → `authors` | required |
| `body` / `liveIntro` | richText (Lexical) | `body` for articles, `liveIntro` for live |
| `liveUpdates[]` | array | `postedAt`, `text`, optional `image` (live only) |
| `heroImage`, `ogImage` | → `media` | |
| `sources[]`, `corrections[]` | arrays | shown on the page |
| `editedBy` | rel → authors | optional "Edited by" in byline + `editor` in JSON-LD |
| `titleEn` | text | English headline → `alternativeHeadline` (SEO) |
| `tags[]` | relationship → `tags` | chips under the story linking to `/topic/<tag slug>`; also OpenGraph `article:tag` |
| `factCheck{claim,claimant,rating}` | group | box on page + `ClaimReview` JSON-LD, only when claim + verdict are filled |
| `videoUrl` | text | YouTube link → lazy `youtube-nocookie` embed |
| `contentLabel` | select | staff / agency / opinion / sponsored / ugc |
| `featured`, `breaking`, `trending` | checkbox | placement flags |
| `featuredRank` | number 1–20 | order of the Display Order stories on the home page: 1 = the big story, the rest the first small cards (shown only when `featured`) |
| `hideAuthor` | checkbox | byline shows "सचेत न्यूज़ डेस्क", JSON-LD author = Organization |
| `needsApproval` | checkbox, indexed | set when a reporter clicks Publish (saved as draft); cleared when an editor publishes. Dashboard + list filter "Pending Approval" |
| `focusKeyphrase` | text | internal SEO guide only |
| `newsKeywords[]` | text[] | `<meta name="news_keywords">` (max 10) |
| `ogTitle`, `ogDescription`, `twitterTitle`, `twitterDescription` | text | social overrides; fall back to meta title/description |
| `canonicalUrl` | https URL | override ONLY for syndicated copies; empty = self-canonical |
| `publishedAt` | date | stamped on first publish, never changed |
| `modifiedAt` / `markUpdated` | date / checkbox | public "updated" time only changes when box ticked |
| `metaTitle` (≤60), `metaDescription` (≤160), `noindex` | SEO | |

## Collection: `categories`
`name` (Hindi), `slug`, `order`, `group` (state / national / other), `intro`, `metaTitle`, `metaDescription`, `showOnHome`.

## Collection: `authors`
`name`, `slug`, `role`, `photo`, `bio` (required, real), `social[]` (an X profile link gives `twitter:creator`), `isDesk` (desk byline; its page exists and bylines link to it, but it is not in the sitemap).

## Collection: `tags` (`src/collections/Tags.ts`)
`name` (unique), `slug` (topic URL, unique; filled from the name by the `tagSlug` hook when empty, Hindi transliterated, a clash gets `-2`; changing it adds a 301 from `/topic/<old>`; migration `20261223_075427_tag_topic_slug` filled it for existing tags), `description` (shown on the topic page and used as its meta description). Staff-only via the API; public pages read it server-side.

## Collection: `pages`
`title`, `slug`, `content` (Lexical); drafts enabled. Public URL `/page/{slug}`.

## Collection: `media`
Upload (JPEG, PNG, WebP, GIF, AVIF; no SVG) with sizes `thumb` 400×225, `card` 800×450, `hero` 1280×720; `alt` and `credit` required. The original is shrunk on upload to at most 1600 px on the longer side (`resizeOptions`, never enlarged), about a third of the storage of a camera-size photo.

## Collection: `users`
Payload auth; `role` = admin / editor / reporter (writer/intern, cannot publish). `bio` (textarea, max 600, migration `20261227_062222_user_bio`, Raghav 2026-12-27): each person edits their own; on save an `afterChange` hook copies it to the linked `authorProfile` (`authors.bio`), which the author page shows. While empty, an `afterRead` field hook shows the linked author's current bio, so the form starts from what the website shows.

## Global: `site-settings`
`siteName`, `tagline`, `homeSections.*` toggles, `rates[]`, `social.*` (links; `social.x` also gives the `twitter:site` handle; the footer shows an icon only for a field holding an http(s) link, so an empty field hides it), `facebookAppId` (numbers only, optional → `fb:app_id`; kept out of `social` so it never lands in the organisation's `sameAs`), `organization.*` (publisher identity, logo).

---

## Cross-System References
None. Cloudinary / external storage is not wired yet (see [06-tech-stack.md](../06-tech-stack.md)).


## Other collections added 2026-12-05
- `web-stories` (slides 3–20), `horoscopes` (one doc/day, 12 signs), `subscribers` (newsletter emails, admin/editor read only), `redirects` (301/302 manager, plugin) – see `docs/20-deployment.md` for migrations/backup.

## Collection: `banners` (`src/collections/Banners.ts`, added 2026-12-06)
Direct / house ads for the fixed ad slots. Fields: `name`, `placement` (device · column · size, e.g. `mobile_center_300x50`, `desktop_right_300x250`, or an "Any size" spot `any_story_middle` / `any_story_end` / `any_page_top`), `device` (`both` / `desktop` / `mobile`, default `both`; Any size only), `pages[]` (home / category / article / author / list; empty = all), `categories[]` (optional targeting), `image` (required, exact size of the placement), `url`, `startsAt`, `expiresAt`, `priority`, `active`. Rendered by `src/components/AdSlot.tsx`; no matching banner → nothing is shown (2026-12-26: the empty "विज्ञापन की जगह" boxes were removed; a banner's space appears only while a real banner runs). Links use `rel="sponsored noopener"`. Category targeting (2026-12-30): a banner with `categories` shows only on those category pages and their stories, and there it wins over an "all pages" banner (no categories) of the same placement; the side rail shows one banner per size (`fitting()` / `railBanners()`). Edited on Admin → Banners (`BannersManager.tsx`): "Show on: All pages / Only <category>" picks which set the screen edits, one banner per placement in each set. "Any size" ads (2026-12-30, `FlexBanners.tsx`, the screen's **Any size** tab): any picture size, rendered by `FlexAds` in `AdSlot.tsx` full width (max 760 px) at the picture's own shape through `next/image` (each screen gets a WebP copy of its width; width/height reserve the space), with a small "विज्ञापन" label; several ads stack in one spot (category ads first, then "all pages" ones, priority order inside each group); `device` hides an ad on the other screen size (720 px breakpoint). Spots: `any_story_middle` after the 2nd paragraph of a story (`ArticleView.tsx`; a shorter story gets it after its text), `any_story_end` after the story's bottom share bar, `any_page_top` under the top slot of category / list pages (`StoryList.tsx`) and author pages. Uploads over 10 MB are refused on the screen. History (2026-12-31): `createdBy` (set on create from the logged-in user), `removedAt` / `removedBy` (set when "Remove" is pressed: the screen PATCHes `removedAt`, the `beforeChange` hook sets `active: false` and `removedBy`); removed banners are skipped by the website (`removedAt: { exists: false }` in `AdSlot.tsx`) and the edit tabs, and listed on the screen's **History** tab (`BannerHistory.tsx`: picture, place, link, added when / by, expiry, removed when / by, status Running / Scheduled / Expired / Paused / Removed). A new picture on a saved banner creates a new banner and removes the old one, so History keeps every picture that ran. `expiresAt` refuses a date already over unless it is the value already saved (so an expired banner can still be paused or removed); the screen checks the same before saving (`pastExpiry()` in `src/components/admin/bannerApi.ts`). Migration `20261231_100244_banner_history`.

## Collection: `news-flashes` (`src/collections/NewsFlashes.ts`, added 2026-12-26)
Headline-only lines for the red Breaking bar (client: "News Flash", no story, photo, URL or page). One field, `headline` (text, required, max 200, spaces trimmed), plus `createdAt`. Editors/admins only for read, create, update and delete (not public; the site reads it on the server). Hidden from the collection list: written, edited and removed on its own screen, Admin → **News Flash** (`/admin/news-flash`, sidebar link below Breaking News; Raghav 2026-12-26). The header (`getFlashes()` in `src/lib/content.ts`) shows only flashes created since 12 am India time (`istDayStart()` in `src/lib/flash.ts`), merged with breaking stories, newest 8 (`mergeTicker()`); a flash is plain text, not a link. The red bar, labelled **NEWS FLASH** (`src/components/header/Ticker.tsx`), shows only the newest item, standing still, and the whole bar links to `/news-flash` (`src/app/(frontend)/news-flash/page.tsx`): the full list with times, newest first, flashes as plain text and breaking stories as links (Raghav 2026-12-26; replaced the "और N" drop-down). Pages refresh every 60–300 s, so a flash leaves the red bar within minutes after midnight; old rows stay in the table. Migration `20261225_185250_news_flashes`.

## Hooks on `articles` (2026-12-06)
- `afterChange`: when a published story's slug or primary category changes, a 301 is created in `redirects` from the old path to the article (a reference, so no redirect chains).
- Edit lock: Payload's built-in document locking (`payload_locked_documents`) is on by default; a second user sees "being edited by …".
- List order (2026-12-27, Raghav): `defaultSort: '-publishedAt'` (newest published on top), and a `beforeOperation` hook appends `-publishedAt`, `-createdAt` to every sorted read. Reason: the admin list reads `_articles_v`, where Payload's own tie-breaker is the version row's `created_at` (last save), so with a tied sort (Status, Pending approval) each edit moved the story to the top. Now an edit never changes a row's place.

## Global additions (2026-12-06)
`site-settings.announcement` = `enabled`, `text` (≤90), `url`, `expiresAt` → thin navy strip under the header on every page.

## Changes 2026-12-26 (Raghav)
- `media` also accepts **MP4 / WebM** videos (for inside a story, the editor's 🎬 Video button, which since 2026-12-31 opens an "Add video" box with Upload first – XHR upload with a progress bar, alt + credit (default "Sachet Today") – and the library second, `MediaButtonsClient.tsx`; Cloudinary stores them under its `video` type, `kindOf()` in `src/storage/cloudinary.ts`). Every other upload field (story photo, live update image, share image, author photo, banner, web story cover / slides, Site settings logo / Breaking image) has `filterOptions: { mimeType: { contains: 'image' } }`, so only photos can be picked there. Largest upload 90 MB (`upload.limits.fileSize` in `src/payload.config.ts`).
- Category names: migration `20261226_062102_category_names` renames "दिल्ली-एनसीआर" → "दिल्ली-NCR" and "यूटिलिटी" → "Utility" where they still have the old name (slugs unchanged).
- `articles.featured` / `featuredRank` (Display Order) is now the only source of the home page's top section.
- 2026-12-26 (Raghav): `POST /api/display-order` writes these two flags straight to the live row and to every saved version of the story (`src/lib/leadFlags.ts`), so a published story with a newer unpublished draft can be added; the draft keeps its text and stays a draft. Never-published stories are refused. On every later update (save, autosave, publish) the Articles `beforeChange` hook copies the live flags back, so an old open form cannot undo the order.
- 2026-12-27 (Raghav): Display Order holds at most **13** stories (`MAX_TOP` in `src/endpoints/displayOrder.ts` and `DisplayOrderView.tsx`; `getDisplayOrder` reads 13). The screen still lists an older, longer order in full but blocks Save until it is down to 13. The "Add stories" list is always newest published first, also after a story is removed from the top (`byNewest` in `DisplayOrderList.tsx`).
