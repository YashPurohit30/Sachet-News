# 13 Security

## Access Control
- CMS login via Payload auth (`src/collections/Users.ts`). Roles in `users.role`: `admin`, `editor`, `reporter` (saved in the JWT). Access helpers live in `src/access.ts`.
- The first user created on an empty DB becomes admin (`Users.access.create`); afterwards only admins create users.
- Public readers can read only `_status: published` articles/pages (`publishedOrStaff`). Reporters can create/update but their publish is downgraded to draft (`Articles.hooks.beforeChange`).

## Secrets
- Env vars: `DATABASE_URL`, `PAYLOAD_SECRET` (see [15-environment-setup.md](15-environment-setup.md)). `.env` is git-ignored; only `.env.example` is committed.
- Never commit real secrets; the dev seed password is for the local Docker DB only (`scripts/seed.mjs`).

## Data Access
- Public content is read through Payload's Local API on the server (`src/lib/site.ts` → `getPayloadClient`). No DB access from client components.

## Input Handling
- Slugs are validated (`src/fields/slug.ts`); meta fields have max lengths; JSON-LD output escapes `<` (`src/components/JsonLd.tsx`).

## Threat Model Notes
- Staging safety: `ALLOW_INDEXING` must be `true` only at launch; otherwise robots.txt disallows all and pages send `noindex` (`src/app/robots.ts`, `src/app/(frontend)/layout.tsx`).

> [!TODO]
> Not yet done: rate limiting on login, 2FA, backups, production CORS/CSRF origins (`serverURL`/`csrf` in `payload.config.ts`), file-upload size limits, consent banner (India DPDP Act).
