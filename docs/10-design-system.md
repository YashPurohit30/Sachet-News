# 10 Design System

> Source of truth for the approved look is the demo repo's index.html (`YashPurohit30/Sachet-News`). This file records what is already applied here.

## Tokens
- Navy `#1d4695` (lightened on client feedback 2026-12-05), red `#c8102e`, bright red for "NEWS" on navy `#ff4d5e`, ink `#14161a`, line `#e7e8eb`, background `#f4f5f7` — CSS variables in `src/app/(frontend)/styles.css`.

## Typography
- Hindi body: Noto Sans Devanagari; Latin/numbers/logo: Inter (`src/app/(frontend)/layout.tsx`). Body line-height 1.75.

## Theming
> [!TODO]
> Dark mode (`prefers-color-scheme`) exists in the demo but is not ported yet.

## Logo
- Wordmark "SACHET" (white, red triangle inside the A) with red "NEWS" between two red lines (client's logo option 3). Currently plain text in the header; SVG port is TODO.

## Component Primitives
> [!TODO]
> Tailwind + shared components are not set up yet.

## Voice & Copy
- Site and menus in Hindi (Devanagari); keep searchable terms in Latin script (IND vs ENG, Sensex, UPI). Labels BREAKING / LIVE are English. Footer links are English.
