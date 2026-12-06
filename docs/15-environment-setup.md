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
