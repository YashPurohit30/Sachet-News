# 00 Project Overview

## Name
Sachet News (सचेत न्यूज़) — final brand name is **not decided yet** (see TODO below).

## Summary
A Hindi-first, mobile-first news website for a news channel ("Sachet" = alert; tagline "आपका जागरुकता, देश की ताकत"). Readers get fast, SEO-friendly article pages; editors publish from a Payload CMS admin at `/admin` without a developer. Goals: Google Search / News / Discover visibility, speed on cheap phones, and ad revenue (AdSense → Ad Manager).

> [!TODO]
> Name options listed by the client: Sachet Now, Sachet Wire, Sachet News, THE PULSE, THE POINT, THE Flash, BHARAT PULSE. Decide, then check trademark (IP India), social handles and domain.

## Current Phase
Backend foundation: Payload CMS + Postgres + SEO layer are scaffolded (`src/payload.config.ts`, `src/app/`). The approved design lives in the separate HTML demo repo (`YashPurohit30/Sachet-News`, index.html, live at https://sachet-news.vercel.app, always `noindex`). The design is ported to Tailwind 4 (header, drawer, ticker, slider, state card, category blocks, article, live timeline, footer). Still to port: saved stories/bookmarks, web stories, horoscope widget.

## Key Features
1. **Articles + Live posts:** one `articles` collection with `type: article | live` (`src/collections/Articles.ts`); live posts have a `liveUpdates` timeline and emit `LiveBlogPosting` schema.
2. **Editor workflow:** three roles – admin, editor, writer/intern (reporters cannot publish, they send for approval); drafts, scheduled publish (`src/access.ts`, `Articles.ts` hooks).
3. **SEO layer:** canonical URLs, sitemap, Google News sitemap, RSS, robots, JSON-LD (see [14-performance.md](14-performance.md) and `src/lib/schema.ts`).
4. **Site settings:** home-section toggles (rates, horoscope, web stories, trending) and publisher identity in the `site-settings` global (`src/globals/SiteSettings.ts`).
