# 15 Environment Setup

## Prerequisites
- Node 22 (repo asks `^22.23.5`; 22.19 works with warnings), npm, Docker (for local Postgres).

## Install & Run
```bash
docker run -d --name sachet-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=sachet -p 5440:5432 -v sachet_pgdata:/var/lib/postgresql/data postgres:16
npm install
npm run dev          # http://localhost:3000  (admin: /admin)
npm run seed         # sample categories, desk author, info pages, 2 sample stories (dev server must be running)
npm run generate:types   # after changing collections
```
Port 5440 is used because 5432/5433 are often taken by other local projects.

## Environment Variables
| Var | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection (`src/payload.config.ts`) |
| `PAYLOAD_SECRET` | yes | Signs Payload auth tokens — long random value in production |
| `NEXT_PUBLIC_SITE_URL` | yes for prod | Base URL for canonicals, sitemaps, JSON-LD (`src/lib/site.ts`); defaults to `http://localhost:3000` |
| `ALLOW_INDEXING` | launch only | `true` removes the global noindex (meta + `X-Robots-Tag`); anything else keeps every page noindex. Read at build time for headers → redeploy after changing it |

Copy `.env.example` → `.env`. Never commit real secrets.

## Notes
- Without `ALLOW_INDEXING=true` the whole site is `noindex, follow` (meta + header) while robots.txt still allows crawling – safe for staging and testable by SEO tools.
- The first user created at `/admin` (or by `npm run seed`) becomes admin.
- Schema changes are applied automatically by Payload in dev (push mode). TODO: switch to migrations (`payload migrate`) before production.

## Tests
Never run the integration or browser tests against the live site: they create users and stories. Use a throw-away local database.

| Command | What it checks | Needs a server? |
|---|---|---|
| `npm run test:unit` | Pure functions: slugify, URL rule, keywords, YouTube and X post links, article body rendering (`tests/unit/body.spec.ts`), footer social icons (`tests/unit/social.spec.ts`), News Flash day cut-off and red bar order (`tests/unit/flash.spec.ts`), SEO meta, schema.org JSON-LD, cards (`tests/unit/`) | No |
| `npm run test:int` | Real API calls: roles and access, draft → publish rules, redirects, Trash, approval, Display Order, banners, sign-up, uploads, draft leaks, SEO files, page status codes (`tests/int/`) | Yes |
| `npm run test:e2e` | Browser tests at phone (375 px) and desktop width: public pages and the admin (`tests/e2e/`) | Yes |

Local test server (Docker Postgres on port 5440):
```bash
docker start sachet-pg
docker exec sachet-pg psql -U postgres -c "drop database if exists sachet_test" -c "create database sachet_test"
DATABASE_URL=postgres://postgres:<password>@localhost:5440/sachet_test npm run migrate
DATABASE_URL=postgres://postgres:<password>@localhost:5440/sachet_test npx next dev -p 3411
SEED_URL=http://localhost:3411 node scripts/seed.mjs   # seed admin: admin@sachet.local
```
`TEST_URL` (default `http://localhost:3411`), `TEST_ADMIN_EMAIL` and `TEST_ADMIN_PASSWORD` override the defaults. `scripts/vitest.mjs` runs Vitest from the folder spelled `C:\…`; on Windows a terminal opened at `c:\…` otherwise finds no tests.
Run all three before every release; add a test for every bug fixed (see the `REGRESSION` tests).
