# 14 Performance & SEO

## Budgets
- Mobile Core Web Vitals at p75: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 (client SEO guideline).

> [!TODO]
> Not measured yet — no production deployment. Measure with PageSpeed / Search Console after launch.

## Fetching Strategy
- Pages render on the server and use ISR (`export const revalidate = 60` on home/article; 300 on author/info pages). Detail routes export an empty `generateStaticParams()` so each story is cached after its first visit (before 2026-12-06 they were `no-store`). Category/latest pages read `?page` and stay dynamic.
- On-demand refresh: publishing/updating/deleting a story calls `revalidatePath` for the story, its categories, home, latest, live, sitemaps and RSS (`src/lib/revalidate.ts`); settings, banners, categories, pages, authors refresh the whole site.
- Category archives paginate with crawlable `?page=N` links (12 per page, `src/app/(frontend)/[category]/page.tsx`).

## Rendering
- Server Components by default; article hero uses `next/image` with fixed 1280×720 dimensions (standard story photo, 16:9) and `priority` (`[category]/[slug]/page.tsx`). Fonts via `next/font` with `display: swap`.

## SEO implementation (source of truth for what is built)
| Concern | Where |
|---|---|
| URL shape `/{category}/{slug}`; wrong category → 308 to canonical | `src/app/(frontend)/[category]/[slug]/page.tsx` |
| Self-referencing canonical (article, category incl. each paginated page) | `generateMetadata` in the same files |
| NewsArticle / LiveBlogPosting, BreadcrumbList, NewsMediaOrganization, WebSite+SearchAction, ProfilePage, CollectionPage | `src/lib/schema.ts`, `src/components/JsonLd.tsx` |
| Sitemap at /sitemap.xml (published, indexable only) | `src/app/sitemap.ts` |
| Google News sitemap (last 48 h only) | `src/app/news-sitemap.xml/route.ts` |
| RSS | `src/app/rss.xml/route.ts` |
| Indexing switch: `robotsMeta()` used by every page + `X-Robots-Tag` header; robots.txt always crawlable (blocks `/admin`, `/api/` except `/api/media/`, `/search`, `/subscribe`) | `src/lib/seo.ts`, `next.config.ts`, `src/app/robots.ts`, env `ALLOW_INDEXING` |
| Google Analytics (Google tag `GTM-N4DMZW8G`, client's account, added 2026-12-27): async script right after `<head>` in the public layout, only when `ALLOW_INDEXING=true` (live site); never in `/admin`, local or test runs | `src/app/(frontend)/layout.tsx`, `src/lib/site.ts` |
| Google "Add to favorites" button (formerly Preferred Sources; Raghav 2026-12-27): `<div google-favorites-btn>` in the story byline row plus Google's async publisher script from news.google.com (`lazyOnload`); fixed-height box, so no layout shift. Live site only (`ALLOW_INDEXING=true`), story pages only. **Switched off 2026-12-27** (`SHOW = false`): Google answered "can't be added at the moment" because it does not list the new site yet; turn it on again once Google accepts it | `src/components/GoogleFavorite.tsx`, `src/components/ArticleView.tsx` |
| `pageMeta()` – one helper for title, description (clipped 160), canonical, OG (siteName, locale, image), X card | `src/lib/seo.ts` |
| Default share image 1200×630, publisher logo, favicon, app icons, web manifest (drawn in code) | `src/lib/brand/marks.tsx`, `src/app/og-default.png`, `logo.png`, `favicon.ico`, `(frontend)/icon.tsx`, `apple-icon.tsx`, `src/app/manifest.ts` |
| Exactly one H1 on every page type; list cards use H2 under it | `Section`/`StoryList h1`, page files |
| Real 404 page (status 404, noindex) and `?page=N` beyond the end → 404 (no soft 404) | `src/app/(frontend)/not-found.tsx`, category/latest pages |
| Uppercase URLs → 301 to lowercase; trailing slash → 308 | `src/proxy.ts`, Next default |
| Paginated titles/descriptions get " – पेज N" | `pageSuffix()` |
| Empty category / author / web-stories / rashifal pages are noindex and left out of the sitemap | page files, `sitemap.ts` |
| Image sitemap entries, `lastmod` for home/categories/authors, syndicated (`canonicalUrl`) stories excluded | `src/app/sitemap.ts`, news sitemap, RSS |
| Publisher inline in NewsArticle (name + logo), image fallback, `sameAs` from Site settings → social, LiveBlogPosting `coverageEndTime` when "Live coverage finished" | `src/lib/schema.ts` |
| ads.txt served from Site settings | `src/app/ads.txt/route.ts` |
| Live SEO score in the article editor (Heading 25–110 characters, Meta Title up to 60, Description 70–160, image, 150+ words; each check measures the number its label shows) | `src/components/admin/SeoChecklist.tsx` |
| Real published/updated dates (`modifiedAt` changes only on "Significant update") | `src/collections/Articles.ts` hook |
| Alt text + credit required on every image | `src/collections/Media.ts` |
| Empty author pages are `noindex`; author page shows photo, role, bio, profile links (`rel=me`), story count, ProfilePage schema, paginated (404 past the last page) | `src/app/(frontend)/author/[slug]/page.tsx` |
| SEO audit 2026-12-23: dates `YYYY-MM-DDTHH:mm:ss+05:30` everywhere (`iso()`), share bar, `twitter:site` / `fb:app_id` (layout head, from Site settings) and `twitter:creator` (author's X link), heading order (one H1 per page, story headlines H3, lists: first story H2), category/author links on cards via stretched links, logo `role="img"` with the brand name, ItemList (home, category, topic) + WebPage (home) schema | `src/lib/site.ts`, `src/components/ShareBar.tsx`, `src/app/(frontend)/layout.tsx`, `src/components/Cards.tsx`, `src/components/home/TopStories.tsx`, `src/lib/schema.ts` |
| Topic pages `/topic/<tag slug>`: self-canonical, paginated, CollectionPage + breadcrumb schema; `noindex` and not in the sitemap under 3 stories, 404 with none; refreshed on publish | `src/app/(frontend)/topic/[slug]/page.tsx`, `src/app/sitemap.ts`, `src/lib/revalidate.ts` |

Search page `/search` (noindex, disallowed in robots) is built in `src/app/(frontend)/search/page.tsx`; `/latest` and `/live` list pages exist. `/news-flash` (2026-12-26) lists everything in the red bar with times (today's News Flash headlines + breaking stories), canonical to itself, noindex while empty, not in the sitemap (changes all day, like `/latest`).

> [!TODO]
> Still to build: consent banner (before ads), `hreflang` (only when an English edition exists), AMP Web Stories (Google shows Web Stories only in AMP format – current `/web-stories` pages are normal pages; build before switching the section on), 410 for intentionally removed stories, sitemap index when articles pass ~45 000. Measure real Core Web Vitals with PageSpeed Insights on the staging URL – local Lighthouse numbers vary with laptop load (benchmark index).

## Known Hot Paths
> [!TODO]
> None measured yet. The root layout queries categories and `site-settings` on every render; revisit with caching if it shows up in profiling.
- No layout shift from the A−/A+ text size: `src/app/(frontend)/layout.tsx` applies the saved size (`localStorage sn-fs2` → `--fs`) in `<head>` before the first paint.

**Client page cache (2026-12-26):** `experimental.staleTimes.static = 30` in `next.config.ts` (Next's default is 5 minutes): after a headline edit or a Display Order change the browser does not keep showing an old home page for long. The logo and "होम" links are plain `<a href="/">` so a tap on the home page loads it again. Ad slots are off on the home page and inside stories for now (category / list pages and the story's side rail still show real banners only). With no running banner there is no ad box anywhere: the empty placeholders were removed on 2026-12-26.
