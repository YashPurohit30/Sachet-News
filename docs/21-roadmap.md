# 21 Roadmap

## Now
- CMS foundation + SEO layer scaffolded (collections, sitemaps, JSON-LD). Next: review in `/admin` with the editor (Raghav).

## Next
1. Saved stories/bookmarks, web stories, horoscope widget (design already approved in the demo).
2. Cloudinary (or S3) media storage; migrations instead of dev push.
3. Image sitemap, ads.txt, consent banner, ad slots with reserved sizes.
4. Deploy (Vercel Pro or VPS), Cloudflare, Search Console + GA4, Publisher Center.

## CMS polish (from `docs/22-publive-cms-review.md`)
Done 2026-12-06: editor fields, approval status, banners + announcement bar, Lead ranking, auto 301 on permalink change, dashboard stats. Next candidates: tags manager (admin-only), category brand colour / parent tree, image focus point, Video / Photo Gallery post types, newsletter sending, push notifications.

## Later
- English edition (`/en/`, hreflang), Web Stories, rates/horoscope widgets (toggles already in `site-settings`), push notifications, optional FastAPI AI service.

## Done
- 2026-12-05: demo design ported to Tailwind 4 (header/drawer/ticker/slider, राज्यवार card, category blocks, article + live timeline, search, latest, live pages, dark mode).
- 2026-12-05: Payload 3.94 + Next 16 scaffolded with Postgres; collections for articles (article/live), categories, authors, pages, media, users; `site-settings` global.
- 2026-12-05: sitemap, News sitemap, RSS, robots (noindex until launch), JSON-LD, canonical logic, crawlable pagination.
- 2026-12-06: full SEO audit + fixes (indexing switch, caching, H1s, 404, icons/OG image, schema, sitemaps, ads.txt, SEO score in editor) – see `docs/23-seo-testing.md`.
- 2026-12-06: Publive-parity CMS step (migration `20261206_171615_publive_parity`); first successful production `npm run build`.
