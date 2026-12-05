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

## Backup
- `npm run backup` → `backups/*.dump` (needs `pg_dump`). Neon also has point-in-time restore.
- Do this before every migration and on a schedule (weekly minimum). Restore: `pg_restore --clean --no-owner -d <DATABASE_URL> <file>`.

## First deploy checklist
1. Create Neon DB, Cloudinary account, Vercel project (branch `web-app`). 2. Set env vars. 3. Run `npm run migrate`.
4. Open `/admin`, create the first admin; then create Raghav's **editor** account (Users → role Editor).
5. Keep `ALLOW_INDEXING=false` while testing; flip to `true` only at launch.
6. Check: `/robots.txt`, `/sitemap.xml`, `/news-sitemap.xml`, upload one photo (must land in Cloudinary).

## Roles
admin = developer; editor = can publish; reporter = drafts only. Redirects (301/302) are managed in Admin → Redirects.
