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

## Hostinger VPS (moving off Vercel, set up 2026-12-23, not live yet)
Hostinger KVM 1 (1 vCPU, 4 GB RAM + 2 GB swap, Ubuntu 26.04 LTS, Mumbai). It runs as a test copy on Hostinger's own `srvXXXXXXX.hstgr.cloud` address, `noindex` (site setting `ALLOW_INDEXING=false` plus a Caddy `X-Robots-Tag` header). Server address and secrets are not written in this public repo.

**Domain (connected 2026-12-26):** `sachettoday.com` (GoDaddy DNS: A record `@` → the server, CNAME `www` → `sachettoday.com.`) now points at this server. Caddy serves **`www.sachettoday.com`** (main address, automatic Let's Encrypt certificate), sends `sachettoday.com` to it with a 301 (path and query kept), and keeps the Hostinger `srvXXXXXXX.hstgr.cloud` address working for the team during the switch. `NEXT_PUBLIC_SITE_URL=https://www.sachettoday.com`, so canonical URLs, sitemaps, RSS and share links use the domain. **Indexing ON since 2026-12-26** (launch approved): `ALLOW_INDEXING=true`, the Caddy noindex header removed for `www.sachettoday.com` only; robots.txt lists `sitemap.xml` and `news-sitemap.xml`. The Hostinger address keeps `X-Robots-Tag: noindex, nofollow` (a duplicate of www), `/admin` stays noindex, empty categories stay noindex until they have stories. Next: Google Search Console (Domain property `sachettoday.com`, DNS TXT verification in GoDaddy, owned by the client's Google account) and submit both sitemaps. The old Vercel site is noindex and untouched. `sachettoday.in` (same GoDaddy account) is not pointed anywhere yet.

| Piece | Where |
|---|---|
| Security | `ufw` (only 22, 80, 443 in), `fail2ban` (5 failed SSH logins in 10 min → 1 h ban), unattended security upgrades, admin SSH by key |
| Site user | `sachet` (no password, no sudo); code in `/srv/sachet/app` (clone of `web-app`) |
| Settings | `/srv/sachet/sachet.env` (root:sachet, 640). `DATABASE_URL` is the server's own PostgreSQL; `NEXT_PUBLIC_SITE_URL` is the test address; `CLOUDINARY_FOLDER` is the live folder + `-staging` |
| Run a command with the settings | `sudo -u sachet /usr/local/bin/sachet-env <cmd>` (loads the settings literally, works in `/srv/sachet/app`) |
| Website | systemd `sachet.service` → `next start` on `127.0.0.1:3000`, `Restart=always` |
| HTTPS | Caddy (`/etc/caddy/Caddyfile`): test address → `reverse_proxy 127.0.0.1:3000`, automatic certificate; anything else → 404 |
| Database | PostgreSQL 18, listens on localhost only; database and role `sachet` |
| Copies of Neon | `/srv/backups/neon-<date>.dump` (root only) |

**Update the server to the latest `web-app`** (as root): run `sachet-deploy` (`/usr/local/bin/sachet-deploy`: pull, `npm ci`, migrate, build, restart; stops at the first failure). The build replaces `.next` in place, so the test site can show errors for a few minutes while it builds; build into a separate folder before launch. By hand it is: `cd /srv/sachet/app && sudo -u sachet git pull && sudo -u sachet npm ci && sudo -u sachet /usr/local/bin/sachet-env npx payload migrate < /dev/null && sudo -u sachet /usr/local/bin/sachet-env env NODE_OPTIONS="--no-deprecation --max-old-space-size=3000" npx next build && systemctl restart sachet`. The build uses a 3 GB memory limit instead of the 8 GB in `npm run build`.

**Photos while two copies run:** the test copy uses its own Cloudinary folder (`<live folder>-staging`), filled once by copying the files the database uses, so a photo deleted or uploaded on the test copy never touches the live site. At switch-over: copy the data from Neon again, set `CLOUDINARY_FOLDER` back to the live folder, rebuild, restart. The copied data brings the old site name from Neon: after the copy set Admin → Site settings → Site name to "Sachet Today" (the test copy already has it; the live Neon database still says "Sachet News"). Also set Site settings → Social (client 2026-12-25): Facebook `https://www.facebook.com/profile.php?id=61597709054711`, X `https://x.com/Sachet_today`, WhatsApp `https://whatsapp.com/channel/0029Vb9psr6DJ6GwYeW7Tk2z`; YouTube and Instagram empty (hidden). The tagline spelling ("आपकी जागरूकता, देश की ताकत", 2026-12-26) is fixed by migration `20261225_190301_tagline_spelling` when it runs after the copy.

**Scheduled-post runner (Hostinger, done 2026-12-26):** `/etc/cron.d/sachet-jobs` runs `/usr/local/bin/sachet-run-jobs` every minute as root; it reads `CRON_SECRET` from `/srv/sachet/sachet.env` and calls `http://127.0.0.1:3000/api/payload-jobs/run?allQueues=true` (without the secret the endpoint answers 401). Failures go to the journal: `journalctl -t sachet-jobs`. Before it was switched on, two stale jobs copied from Neon were deleted (an unpublish for a deleted story and a publish for a story in Trash); after any later data copy from Neon, check `payload_jobs` for old pending jobs the same way before the runner picks them up.

**Daily database backup (Hostinger, done 2026-12-26):** `/etc/cron.d/sachet-backup` runs `/usr/local/bin/sachet-backup` at 02:30 server time: `pg_dump -Fc` to `/root/backups/daily/sachet-YYYYMMDD-HHMM.dump` (chmod 600), newest also as `latest.dump`, files older than 14 days removed; log `journalctl -t sachet-backup`. Off the server: the admin's laptop has a Windows task "Sachet DB backup" (daily 21:00, runs at the next start if the laptop was off) with a PowerShell script in the laptop's backup folder (outside this repo) that runs `sachet-backup` over SSH and copies `latest.dump` to the laptop, keeping the newest 30 and writing a log file next to them. Checked: the copy has the same checksum as the server file and restores into an empty database with the same row counts. Restore: `createdb` an empty database, then `pg_restore -d <db> --no-owner < file.dump` (the server's Postgres is version 18; an older `pg_restore` cannot read the file). Media files are on Cloudinary, not in this backup.

**Before launch:** final data copy from Neon (only if wanted: Hostinger is now where the team writes, so copying Neon over it would delete their work), DNS → server and `NEXT_PUBLIC_SITE_URL` = real domain, `ALLOW_INDEXING=true` and the Caddy noindex header removed (all done 2026-12-26), rebuild, sitemap in Search Console.
