# Deployment (beta + production)

## Pieces
| Part | Service | Cost |
|---|---|---|
| App | Vercel (Hobby for beta; Pro or VPS once ads run) | free → paid |
| Database | Neon (Postgres) | free tier |
| Images | Cloudinary | free tier |
| DNS/CDN | Cloudflare | free |

## Environment variables (Vercel → Settings → Environment Variables)
`DATABASE_URL`, `PAYLOAD_SECRET` (long random), `NEXT_PUBLIC_SITE_URL`, `ALLOW_INDEXING=false` until launch,
`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` (optional).

## Database migrations (production never uses dev "push")
- `NODE_ENV=production` turns push off. Schema changes are SQL migrations in `src/migrations/`.
- After changing a collection: `npm run migrate:create -- <name>`, commit the files.
- On deploy run `npm run migrate` against the production DB (first deploy creates all tables).

## Install step patches Payload (keep it)
`npm install` / `npm ci` runs `postinstall` → `scripts/patch-payload.mjs`, which fixes a Payload admin autosave bug in `node_modules` (edits made while a slow autosave was running were overwritten). Every build host must run the normal install (Vercel does; on a VPS use `npm ci`, never copy `node_modules` from Windows). The log shows `[patch-payload] patched` or `already patched`; a `WARNING: code not found` after a Payload upgrade means: check whether upstream fixed it (issues #19368/#17676), then update or remove the patch.

## Scheduled posts need CRON_SECRET
The cron (`vercel.json`, once a day on Vercel Hobby; every 5 min on a VPS) calls `/api/payload-jobs/run`, which only runs with `Authorization: Bearer $CRON_SECRET` (or a logged-in editor/admin). Set `CRON_SECRET` in the host's environment, otherwise scheduled stories never publish by themselves.

## Backup
- `npm run backup` → `backups/*.dump` (needs `pg_dump`). Neon also has point-in-time restore.
- Do this before every migration and on a schedule (weekly minimum). Restore: `pg_restore --clean --no-owner -d <DATABASE_URL> <file>`.

## First deploy checklist
1. Create Neon DB, Cloudinary account, Vercel project (branch `web-app`). 2. Set env vars. 3. Run `npm run migrate`.
4. Open `/admin`, create the first admin; then create Raghav's **editor** account (Users → role Editor).
5. Keep `ALLOW_INDEXING=false` while testing; flip to `true` only at launch.
6. Check: `/robots.txt`, `/sitemap.xml`, `/news-sitemap.xml`, upload one photo (must land in Cloudinary).

## Two permanent environments (staging for the SEO team + production)
| | Staging | Production |
|---|---|---|
| URL | `staging.<domain>` (or the `*.vercel.app` URL until the domain exists) | `www.<domain>` |
| Vercel | second project (or Preview env) on branch `web-app` | project on the release branch |
| Database | Neon **branch** of the main DB (free, copy of real data) or a separate free DB with sample data (`npm run seed`) | Neon main |
| `ALLOW_INDEXING` | `false` (always) | `true` from launch day |
| `NEXT_PUBLIC_SITE_URL` | the staging URL | the live URL |

Staging sends `noindex` on every response but is **not** password-protected and **not** blocked in robots.txt, so Google's testing tools (Rich Results Test, PageSpeed Insights, URL Inspection on a verified property) and crawlers like Screaming Frog can read it. The SEO team does not need a CMS login to test – give them only the site URL (or a Writer/Intern login if they must see the CMS). Guide for them: `docs/23-seo-testing.md`.

## Roles
admin = everything incl. Banners + Team; editor = newsroom, can publish; reporter = writer/intern, drafts + send for approval. Redirects (301/302) are managed in Admin → Redirects.
