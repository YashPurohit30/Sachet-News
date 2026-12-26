# 10 Design System

> Source of truth for the approved look is the demo repo's index.html (`YashPurohit30/Sachet-News`). This file records what is already applied here.

## Tokens
- Navy `#1d4695` (lightened on client feedback 2026-12-05), red `#c8102e`, bright red for the red word under SACHET on navy `#ff4d5e`. Colours are CSS variables using `light-dark()` in `src/app/(frontend)/styles.css`, exposed to Tailwind via `@theme inline` (`bg-navy`, `text-red`, `bg-card`, `border-line`, `bg-page`, `text-ink2`…). Breakpoints: `sm` 720px, `md` 900px, `lg` 1024px.

## Typography
- Hindi body: Noto Sans Devanagari; Latin/numbers/logo: Inter (`src/app/(frontend)/layout.tsx`). Body line-height 1.75.

## Theming
Dark mode follows `prefers-color-scheme` automatically via `light-dark()` tokens (checked in the browser pane).

## Logo
- Wordmark "SACHET" (white, red triangle inside the A) with red "TODAY" between two red lines (client logo, 2026-12-25: the word under SACHET changed from NEWS to TODAY; the site name is now Sachet Today / सचेत टुडे, set in `SITE_NAME` and `SITE_NAME_HI` in `src/lib/site.ts`, plus Admin → Site settings → Site name, which is stored in the database). SVG component `src/components/Logo.tsx`, used in header, drawer and footer.

## Component Primitives
Story text (`.prose-hi` on the site and the matching `.LexicalEditorTheme__*` rules in `src/app/(payload)/custom.scss` for the admin editor) use one set of values: 18px text, line-height 1.85, 18px after each paragraph; H2 24px (18px above, same as the gap between paragraphs / 14px below), H3 20px (24 / 12), H4 18px (20 / 10). Change both together.

Shared components live in `src/components/` (`Cards.tsx`: RowN (small photo left, centred on the text), StoryCard, CatBlock, Section, Ad; `Thumb.tsx`; `home/TopStories.tsx` = top of the home page (client request 2026-12-25): story no. 1 big, then up to 12 small cards with only photo, headline and a small category label (LIVE / BREAKING instead of it). Only Display Order stories, in their order (`getDisplayOrder()` in `src/lib/content.ts`; 2026-12-26: newer stories never push them out, an empty Display Order leaves the section out). Phone: big story, then rows with the small photo on the left; tablet: big story across, 3 small cards per row; desktop (12-column grid): big story in 7 columns, the first 4 small stories as rows in the other 5 beside it (Raghav 2026-12-25: big story a little narrower, side cards wider), the rest 4 per row below. One list in reading order, no client-side JavaScript (the old 2-slide slider was removed); `Social.tsx`; `header/*`; `home/*`). Component classes (`.sh`, `.thumb`, `.tagpill`, `.ad-*`, `.tl`, `.prose-hi`, drawer, ticker) are in `styles.css` under `@layer components`. Image placeholders use a gradient until an editor adds a photo.

## Voice & Copy
- Site and menus in Hindi (Devanagari); keep searchable terms in Latin script (IND vs ENG, Sensex, UPI). Labels BREAKING / LIVE are English. Footer links are English.
