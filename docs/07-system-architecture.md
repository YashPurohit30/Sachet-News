# 07 System Architecture

> Product-level summary. Deep dive: [`ARCHITECTURE.md`](ARCHITECTURE.md). Keep them consistent.

## Diagram
```mermaid
flowchart LR
  R[Reader browser] --> N[Next.js app: src/app/(frontend)]
  E[Editor browser] --> A[Payload admin: /admin]
  N --> P[Payload Local API]
  A --> P
  P --> DB[(PostgreSQL)]
  N --> S[sitemap.xml / news-sitemap.xml / rss.xml / robots.txt]
```

## Layers
- **Client:** server-rendered Next.js pages with ISR (`src/app/(frontend)/`).
- **API / CMS:** Payload runs inside the same Next.js app (`src/app/(payload)/`); REST at `/api`, admin at `/admin`.
- **Backends:** PostgreSQL only (see [database/collections.md](database/collections.md)).

## Data Flow
Editor saves/publishes in `/admin` → Payload writes to Postgres → public pages read the published docs through the Local API and revalidate every 60 s → sitemap/RSS routes regenerate on their own `revalidate` windows.
