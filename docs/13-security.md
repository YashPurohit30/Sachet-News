# 13 Security

## Access Control
- CMS login via Payload auth (`src/collections/Users.ts`). Roles in `users.role`: `admin` (everything), `editor` (newsroom, no Banners/Team), `reporter` = writer/intern (cannot publish; saved in the JWT). See `docs/24-client-requirements-2026-12-07.md`. Access helpers live in `src/access.ts`.
- The first user created on an empty DB becomes admin (`Users.access.create`); afterwards only admins create users.
- Public readers can read only `_status: published` articles/pages (`publishedOrStaff`). Reporters' publish is downgraded to draft + Pending Approval (`Articles.hooks.beforeChange`).

## Secrets
- Env vars: `DATABASE_URL`, `PAYLOAD_SECRET` (see [15-environment-setup.md](15-environment-setup.md)). `.env` is git-ignored; only `.env.example` is committed.
- Never commit real secrets; the dev seed password is for the local Docker DB only (`scripts/seed.mjs`).

## Data Access
- Public content is read through Payload's Local API on the server (`src/lib/site.ts` → `getPayloadClient`). No DB access from client components.

## Input Handling
- Slugs are validated (`src/fields/slug.ts`); meta fields have max lengths; JSON-LD output escapes `<` (`src/components/JsonLd.tsx`).

## Threat Model Notes
- Staging safety: `ALLOW_INDEXING` must be `true` only at launch. Until then every response sends `noindex` (meta robots via `src/lib/seo.ts` + `X-Robots-Tag` header in `next.config.ts`); robots.txt stays crawlable so SEO tools work.
- Security headers on every response (`next.config.ts`): `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy`, HSTS on https production. `/admin` always sends `X-Robots-Tag: noindex, nofollow`.

> [!TODO]
> Not yet done: rate limiting on login, 2FA, backups, production CORS/CSRF origins (`serverURL`/`csrf` in `payload.config.ts`), file-upload size limits, consent banner (India DPDP Act).
