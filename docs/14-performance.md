# 14 Performance & SEO

## Budgets
- Mobile Core Web Vitals at p75: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 (client SEO guideline).

> [!TODO]
> Not measured yet — no production deployment. Measure with PageSpeed / Search Console after launch.

## Fetching Strategy
- Pages render on the server and use ISR (`export const revalidate = 60` on home/category/article; 300 on author/info pages). Data comes from the Payload Local API (`src/lib/site.ts`).
- Category archives paginate with crawlable `?page=N` links (12 per page, `src/app/(frontend)/[category]/page.tsx`).

## Rendering
- Server Components by default; article hero uses `next/image` with fixed 1200×675 dimensions and `priority` (`[category]/[slug]/page.tsx`). Fonts via `next/font` with `display: swap`.

## SEO implementation (source of truth for what is built)
| Concern | Where |
|---|---|
| URL shape `/{category}/{slug}`; wrong category → 308 to canonical | `src/app/(frontend)/[category]/[slug]/page.tsx` |
| Self-referencing canonical (article, category incl. each paginated page) | `generateMetadata` in the same files |
| NewsArticle / LiveBlogPosting, BreadcrumbList, NewsMediaOrganization, WebSite+SearchAction, ProfilePage, CollectionPage | `src/lib/schema.ts`, `src/components/JsonLd.tsx` |
| Sitemap at /sitemap.xml (published, indexable only) | `src/app/sitemap.ts` |
| Google News sitemap (last 48 h only) | `src/app/news-sitemap.xml/route.ts` |
| RSS | `src/app/rss.xml/route.ts` |
| robots.txt + global noindex until launch | `src/app/robots.ts`, `layout.tsx`, env `ALLOW_INDEXING` |
| Real published/updated dates (`modifiedAt` changes only on "Significant update") | `src/collections/Articles.ts` hook |
| Alt text + credit required on every image | `src/collections/Media.ts` |
| Empty author pages are `noindex` | `src/app/(frontend)/author/[slug]/page.tsx` |

Search page `/search` (noindex, disallowed in robots) is built in `src/app/(frontend)/search/page.tsx`; `/latest` and `/live` list pages exist.

> [!TODO]
> Still to build: image sitemap, ads.txt, consent banner, `hreflang` (only when an English edition exists), Web Stories, 404/410 handling for removed stories, Organization `sameAs` social URLs, og:image fallback.

## Known Hot Paths
> [!TODO]
> None measured yet. The root layout queries categories and `site-settings` on every render; revisit with caching if it shows up in profiling.
