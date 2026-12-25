# 23 SEO testing guide (for the SEO team)

The SEO team tests the **staging** site permanently. Staging is a full copy of the live setup, so anything that passes there behaves the same in production. The only difference is that staging is never indexed. Setup is described in `docs/20-deployment.md` ("Two permanent environments").

## What is intentionally different on staging
- Every page and file sends `noindex` (meta robots `noindex, follow` + HTTP header `X-Robots-Tag: noindex`). Lighthouse will report **"Page is blocked from indexing"** – expected on staging only. On production (`ALLOW_INDEXING=true`) this disappears and the robots meta becomes `index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1`.
- robots.txt is the **same** as production (crawling allowed), so tools can fetch pages.
- Content may be sample data (marked "नमूना").

## URLs to test
| Type | Example |
|---|---|
| Home | `/` |
| Category (+ pagination) | `/india`, `/india?page=2` |
| Article / Live blog | `/{category}/{slug}` |
| Latest / Live list | `/latest`, `/live` |
| News Flash list | `/news-flash` (noindex while empty) |
| Author | `/author/{slug}` |
| Trust pages | `/page/about-us`, `/page/editorial-policy`, `/page/correction-policy`, … |
| Technical | `/robots.txt`, `/sitemap.xml`, `/news-sitemap.xml`, `/rss.xml`, `/ads.txt`, `/manifest.webmanifest`, `/favicon.ico`, `/logo.png`, `/og-default.png` |
| Error handling | any unknown URL → 404; `/India` → 301 `/india`; `/india/` → 308 `/india` |

## Tools
| Check | Tool |
|---|---|
| Core Web Vitals, Lighthouse | PageSpeed Insights (pagespeed.web.dev) – use this, not a local laptop run |
| Structured data | Rich Results Test, Schema Markup Validator |
| Crawl: status codes, canonicals, titles, H1, duplicates, orphan pages | Screaming Frog (respect robots.txt; noindex is expected) |
| Mobile rendering | Chrome DevTools device mode, a real low-end Android phone |
| Feeds | `/sitemap.xml`, `/news-sitemap.xml`, `/rss.xml` in the browser or a validator |

## What is built (expected results)
- One H1 per page; titles ≤ 70 characters (the " – सचेत न्यूज़" suffix is dropped automatically for long titles); descriptions ≤ 160.
- Self-referencing canonical on every indexable page; paginated pages are self-canonical with " – पेज N" in title and description; tracking parameters (`?utm_…`) keep the clean canonical.
- Open Graph + X card on every page, with a branded 1200×630 fallback image.
- Schema: NewsMediaOrganization (logo, policies, sameAs), WebSite, BreadcrumbList, NewsArticle / LiveBlogPosting (publisher name + logo inline, image, dates, author Person/Organization), CollectionPage, ProfilePage, ClaimReview only for real fact-checks.
- Sitemaps: only indexable 200 URLs; images included; News sitemap = last 48 hours only.
- Articles are cached (ISR) and refreshed instantly when an editor publishes or updates.
- 404 pages return status 404; empty categories, authors and sections are noindex and not in the sitemap.

## Known gaps (on the roadmap)
- AMP Web Stories (needed before the Web Stories section is switched on).
- Consent banner (before ads go live).
- hreflang (only when the English edition launches).
