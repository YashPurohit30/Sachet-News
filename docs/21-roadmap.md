# 21 Roadmap

## Now
- CMS foundation + SEO layer scaffolded (collections, sitemaps, JSON-LD). Next: review in `/admin` with the editor (Raghav).

## Next
1. Saved stories/bookmarks, web stories, horoscope widget (design already approved in the demo).
2. Cloudinary (or S3) media storage; migrations instead of dev push.
3. Image sitemap, ads.txt, consent banner, ad slots with reserved sizes.
4. Deploy (Vercel Pro or VPS), Cloudflare, Search Console + GA4, Publisher Center.

## CMS polish (from `docs/22-publive-cms-review.md`)
Editor fields + approval status, banners, featured ranking, dashboard stats, tags manager.

## Later
- English edition (`/en/`, hreflang), Web Stories, rates/horoscope widgets (toggles already in `site-settings`), push notifications, optional FastAPI AI service.

## Done
- 2026-12-05: demo design ported to Tailwind 4 (header/drawer/ticker/slider, राज्यवार card, category blocks, article + live timeline, search, latest, live pages, dark mode).
- 2026-12-05: Payload 3.94 + Next 16 scaffolded with Postgres; collections for articles (article/live), categories, authors, pages, media, users; `site-settings` global.
- 2026-12-05: sitemap, News sitemap, RSS, robots (noindex until launch), JSON-LD, canonical logic, crawlable pagination.
