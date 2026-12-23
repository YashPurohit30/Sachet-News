# 08 Folder Structure

```
sachet-news-web/
├── src/
│   ├── app/
│   │   ├── (frontend)/        # public site: layout, home, [category], [category]/[slug], author/[slug], topic/[slug], page/[slug]
│   │   ├── (payload)/         # Payload admin + REST/GraphQL routes (generated, don't hand-edit)
│   │   ├── robots.ts, sitemap.ts
│   │   ├── news-sitemap.xml/  # Google News sitemap route
│   │   └── rss.xml/           # RSS route
│   ├── collections/           # Articles, Categories, Authors, Pages, Media, Users
│   ├── globals/               # SiteSettings
│   ├── fields/                # reusable field configs (slug)
│   ├── components/            # shared UI: Cards, Thumb, Logo, Social, Footer, header/*, home/*, JsonLd
│   ├── lib/                   # site.ts (URLs, Payload client), schema.ts (JSON-LD builders), content.ts (Card shape, home queries)
│   ├── access.ts              # role-based access helpers
│   ├── payload.config.ts      # CMS config
│   └── payload-types.ts       # generated — run npm run generate:types
├── scripts/seed.mjs           # dev sample data via REST
├── tests/                     # template Vitest/Playwright setup
├── docs/                      # source of truth (you are here)
└── .claude/skills/ai-docs/    # docs generator skill
```

## Placement Rules
- New content type → new file in `src/collections/`, register in `src/payload.config.ts`, then `npm run generate:types` and update [database/collections.md](database/collections.md).
- New JSON-LD type → builder in `src/lib/schema.ts`, rendered with `<JsonLd>`; only for content visible on the page.
- New public route → under `src/app/(frontend)/`; add `generateMetadata` with a canonical, and add it to `src/app/sitemap.ts` if indexable.
- Server-only code (Payload client) stays in server components / route handlers; never import `src/lib/site.ts` into a `'use client'` file.
