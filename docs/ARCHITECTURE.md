# System Architecture — Sachet News

## Overview
A server-rendered Hindi news site with an embedded CMS: one Next.js 16 app contains both the public pages and the Payload admin, backed by one PostgreSQL database.

---

## Integration Strategy
1. **Phase 1 (done):** CMS data model + SEO plumbing, minimal unstyled frontend.
2. **Phase 2 (next):** port the approved HTML demo design to Tailwind on top of the same routes and data.
3. **Phase 3:** media on Cloudinary, deployment, Search Console/GA4, launch (`ALLOW_INDEXING=true`).

Key invariant: URLs are `/{category}/{slug}` and never change after publishing; the design layer can change freely without touching routes or schema.

---

## Client Layer
- **Framework:** Next.js 16 App Router, React 19
- **Styling:** plain CSS now, Tailwind planned
- **UI Library:** none yet
- **Data Fetching:** Server Components calling the Payload Local API (`src/lib/site.ts`), ISR via `revalidate`

---

## Backend / Aggregation Layer
Payload CMS (same process as Next.js).

### Core Systems
1. **PostgreSQL 16** (`src/payload.config.ts`)
   - **Role:** all content, users, versions
   - **Auth:** `DATABASE_URL`
2. **Payload auth** (`src/collections/Users.ts`)
   - **Role:** editor/admin login (both full access)
   - **Auth:** JWT signed with `PAYLOAD_SECRET`

> [!TODO]
> No `current-infrastructure/` docs yet — add one for Postgres and Cloudinary when production hosting is chosen.

---

## Security Model
1. **Access control:** role checks in `src/access.ts`; drafts hidden from the public.
2. **Secrets never leak:** `DATABASE_URL` and `PAYLOAD_SECRET` stay in env, used only server-side.
3. **Small trusted team:** only two roles, both full access (client decision); logins only for trusted people. Add a restricted role again if reporters join.
4. **Write isolation:** all writes go through Payload's access-controlled API; no public write endpoints.
