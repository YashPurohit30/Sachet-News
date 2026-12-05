# 21 Roadmap

## Now
- CMS foundation + SEO layer scaffolded (collections, sitemaps, JSON-LD). Next: review in `/admin` with the editor (Raghav).

## Next
1. Port the approved demo design to Tailwind (home slider, category blocks, drawer, live timeline).
2. Cloudinary (or S3) media storage; migrations instead of dev push.
3. `/search`, image sitemap, ads.txt, consent banner, ad slots with reserved sizes.
4. Deploy (Vercel Pro or VPS), Cloudflare, Search Console + GA4, Publisher Center.

## Later
- English edition (`/en/`, hreflang), Web Stories, rates/horoscope widgets (toggles already in `site-settings`), push notifications, optional FastAPI AI service.

## Done
- 2026-12-05: Payload 3.94 + Next 16 scaffolded with Postgres; collections for articles (article/live), categories, authors, pages, media, users; `site-settings` global.
- 2026-12-05: sitemap, News sitemap, RSS, robots (noindex until launch), JSON-LD, canonical logic, crawlable pagination.
