# 22 Publive CMS review (reference for our admin)

Date reviewed: 2026-12-05. Source: News Nation's **Publive DXP** dashboard (`dashboard.thepublive.com`), opened read-only in the owner's own logged-in Chrome session. Nothing was saved, published or changed. We use it only as a **feature/layout reference**; no design, code or assets are copied.

## Menu structure
- **Content Creation:** Posts, Featured Posts, Media Library, Categories, Tags, Banners
- **Content Distribution:** Newsletter, Push Notification
- **Content Analytics:** Insights
- **Team**
- Home shows: Content Velocity (posts in last 30 days), Average Time To Publish, Quick Actions (Create Category / Tag), announcements.

## Post types
| Type | Notes |
|---|---|
| Article | Main story form (see below) |
| Video | 16:9 custom thumbnail + featured video; rest like Article |
| Web Story | 9:16 portrait slides (min 1080×1920), template picker, portrait + landscape thumbnails, slide count |
| Live Blog | Same form as Article |
| Breaking | Only: name (slug), title, primary category, content |
| Photo Gallery | Article-like form plus **Gallery Slides → Add Slide** and a "Hide Featured Image" toggle (URL `posts/gallery/create`; our first guess at the URL was wrong, not a permission issue) |
| Custom Content, Newsletter, Election Page | Hovering "+" shows two choices each: **Template Page** (pages with system-defined structure) and **Blank Canvas** (unstructured page built with custom code). Template Page form (`posts/custom-page/create`): Title, English Title, Summary, Meta Description, Featured Image + caption, Content editor, **Primary Category only** (no additional category/tags/credits), plus the same right panel. Blank Canvas was not opened. Per-type differences between these three were not separately verified. |

Posts list: tabs **Published / Draft / Pending Approval / Scheduled**, a "Live Running Posts" strip, columns Status, Title, Categories, Credits, Page Views, SEO Score, Timeline. Editor menu (⋮): **Send For Approval**, **Schedule**.

## Article form – every field
**Post details:** Title · English Title (permalink, required) · Summary (250) · Meta Description · Featured Image (1280×720) + Banner Description (caption).
**Content:** TinyMCE editor (bold, italic, link, image, video, table, code).
**Post properties:** Primary Category · Additional Category (optional) · Tags (managed list) · Credits (multi-author, required) · Focus Keyphrase · Published By · Save as Draft.
**Right panel:**
- SEO score ring + pending warnings
- Access Controls → Access Level (paywall-style)
- Date Override → custom date
- SEO Properties → schema type, canonical URL, meta title, OG title/description, Twitter title/description, meta keywords, meta *news* keywords, "Exclude from search engines"
- Code Ingestion → head script + custom CSS

## Quick Create menu (+ top right)
Content types: Article, Video, Web Story, Photo Gallery, Live Blog, Newsletter, Election Page, Breaking, **L2 Category Bar** (a second-level category navigation bar entity). Others: Categories, Tags. Profile menu: Your Profile, Sign Out.

## Other sections
- **Categories:** name, English name (permalink), content type, brand colour, meta title/description, rich description, parent category (paths like `madhya-pradesh/gwalior`), **Smart Rules** (include/exclude by category, tag, author, post type).
- **Tags:** name, English name, meta title, meta description, content.
- **Featured Posts:** drag-to-rank numbered list (1..N) + Save.
- **Banners (details):** Mobile has a single *Center* banner per page type. **Announcement** is a text bar (recommended ≤65 characters) with optional URL and expiry date. Desktop / Mobile / Announcement × Home / Category / Article / Author / Tag page; left + right column; image, URL, expiry date; sizes 728×90, 728×180, 300×50, 300×250, 300×600.
- **Media Library:** image grid, search, filters, upload, detail panel. Selecting an image gives: Image information, **Edit Image Details** (file name, alt text, caption, source/credit), **Image Focus Point** (choose the crop centre), Version History, Copy to clipboard, Delete.
- **Newsletter:** analytics, **groups** (audience segments; the account had ~81k readers), **custom templates** (Single Story / Multi Story, one system Default template), "View Reader Details" (subscriber list),  monthly send quota, DKIM/SPF/DMARC warning.
- **Push Notification:** active subscribers, delivered, click-through rate, campaign list.
- **Insights:** realtime page views (last hour), active users, traffic sources, page-view graph, top Articles / Sources / Categories / Authors.
- **Team:** members with role, MFA status, login-disabled flag. Roles: Owner, Admin, Editor, NewsNation Editor, Content Distributor, Content Writer, Contributor.

## Comparison with our CMS
| Publive | Sachet CMS status |
|---|---|
| Title, summary, meta description, featured image + caption, body, slug | Done |
| English title | Done (`titleEn`, 2026-12-05) |
| Tags | Yes: Tags list in the admin (name, URL, description); chips under each story open the topic page `/topic/<tag>`; thin topics (under 3 stories) are noindex and kept out of the sitemap |
| Credits (authors) / Published By | Done: `author` + `editedBy` (single each) |
| Fact-check | Done (extra): `factCheck` + ClaimReview |
| Sources / corrections / content label | Done (extra, trust & E-E-A-T) |
| Breaking, Featured (lead) flags | Done; Lead order via `featuredRank` (2026-12-06) |
| Live Blog, Web Story, Video embed | Done (Live type, `web-stories`, YouTube embed) |
| Tweet (X post) embed, photo inside the body | Done: `tweet` block in `src/blocks/tweet.ts`; a YouTube or X link alone in a paragraph also becomes an embed (`src/components/ArticleBody.tsx`); the X script loads from platform.twitter.com in the reader's browser (`TweetEmbed.tsx`); body photos show caption and credit |
| Schedule, drafts | Done (`schedulePublish`, drafts) |
| Raghav feedback 2026-12-18 | A Breaking story uses the short form only until it is published; opened from Articles it shows every option (SEO and Tags stay optional for Breaking). Breaking list rows: Push / Delete (no Edit). Body editor has a fixed toolbar (sub head sizes Heading 2 / 3 / 4). A live story with unpublished edits stays under Published. Home: 2 big cards (first 2 of Display Order → breaking → trending), then 10 normal stories (`NewsCard`: on a phone a compact row with the small photo on the left, on larger screens a small card), so the 2 lead cards stand out; the ताज़ा ख़बरें list is gone |
| Pre-launch test pass 2026-12-22 (frontend) | Browser tests `tests/e2e/site.spec.ts` + `tests/e2e/admin.spec.ts` at 375 px (touch) and 1280 px. Fixes found: (1) **lost edits during a slow autosave** (Payload bug #19368/#17676: picking a photo while an autosave was running, then typing, blanked the Summary and saved the blank) – patched by `scripts/patch-payload.mjs` (runs on `postinstall`, keeps the "edited" flag on every field; warns, never fails, if Payload changes); (2) Post for Approval now says why a story could not be approved (e.g. "Main image is required before publishing."); (3) Breaking ticker also pauses on touch and keyboard focus; (4) the reader's A−/A+ size is applied by an inline script in `<head>` before the first paint, so story text no longer jumps on load (CLS); (5) GraphQL switched off (`graphQL.disable`): unused, and its schema failed to build because a fact-check rating option is named `true`. |
| Pre-launch test pass 2026-12-22 (backend) | Real test suite replaces the Payload template tests: `tests/unit` (30), `tests/int` (57, against a local server). Fixes found: URL field now also warns when a story in Trash still holds the URL; uploads accept only JPEG/PNG/WebP/GIF/AVIF (no SVG, which can carry a script); a user's phone number is visible only to admin and that person. |
| Draft loss fix 2026-12-22 | Removed the "delete empty drafts on Create" hook: it checked the main table, but Payload saves drafts only to the versions table, so a written, never-published draft looked empty and was deleted for good when the same person opened Create again 10+ minutes later. Nothing deletes drafts automatically now; empty drafts stay hidden by `baseListFilter`. |
| Key points + counter 2026-12-24 | Raghav: the "मुख्य बातें" box on a draft preview was huge. It is not AI: it was the story's first 3 "sentences", split only at "।", and headings were glued to the text; a story whose sentences end with "." became one giant bullet. Now `keyPointsOf()` (`src/lib/bodyText.ts`) takes the first 3 sentences of the story's paragraphs only (split at । . ! ?; headings, lists, quotes skipped), each cut to 130 characters at a word boundary with "…"; fewer than 3 sentences → no box. CMS: under the body, **Words / Characters / Without spaces** (`BodyCount`, a display-only field, no database change); the SEO score's word count uses the same reader. Tests: unit (Raghav's text), API (`"मुख्य बातें": three short bullets…`), browser (counter updates while typing). |
| Story spacing 2026-12-24 | Raghav (screenshot of the admin story editor): paragraphs and sub heads ran together. Payload's editor theme gave paragraphs 0.55em and sub heads 0.4em below. `custom.scss` now styles the editor like the site (`.prose-hi`): body 18px / line-height 1.85, 18px after every paragraph; H2 24px (28px above, 14px below), H3 20px (24 / 12), H4 18px (20 / 10); lists and quotes the same. The site's sub-head gap below went from 10/8/6px to 14/12/10px so heading and text no longer touch. Measured in the real editor at 375 and 1280 px. |
| Meta Keywords fix 2026-12-24 | Raghav: keywords never showed. Cause: Payload's chip box keeps text only on Enter; typed or pasted text was dropped when the editor clicked away, so no story had any Meta Keywords (live DB checked). `KeywordsField` now keeps text still in the box on blur (capture phase, before the box clears it). `<meta name="keywords">` now lists the Meta Keywords first, then the tags (deduped, max 20); `news_keywords` keeps the first 10 Meta Keywords. Tests: `Meta Keywords typed WITHOUT Enter…` (browser; fails on the old code, passes now) and `Meta Keywords go into <meta name="keywords">…` (API). |
| SEO audit 2026-12-23 | Client's SEO audit sheet. Done: (1) every date (meta `article:*_time`, JSON-LD, `<time>`, sitemaps) is India time with whole seconds, `2026-12-17T19:33:06+05:30` (`iso()` in `src/lib/site.ts`); (2) share bar on stories (WhatsApp, Facebook, X, Telegram, Reddit, copy link; `ShareBar`), under the byline and at the end; (3) `twitter:site` from Site settings → Social → X and `fb:app_id` from Site settings → Facebook App ID (written in the layout `<head>`), `twitter:creator` from the author's X profile link (story + author page; `xHandle()` in `src/lib/seo.ts`); (4) headings: home has one H1 "सचेत न्यूज़: ताज़ा हिंदी ख़बरें" (visually hidden, the design starts with the lead stories) and an H2 for the lead area, every story headline is H3, category names H2; category/topic lists: first story H2, rest H3; story summary H2; author bio H2; (5) links: home category headings link to the category, category labels on cards and slides are links, author names on cards/slides and every byline (also News Desk) link to the author page – cards use a "stretched link" (headline link covers the card) so links are never nested; (6) the wordmark logo has `role="img"` + `aria-label="Sachet News (सचेत न्यूज़)"`; (7) ItemList schema on home, category and topic pages, WebPage on home; (8) tag names trimmed on save, and migration `20261223_181528_seo_audit_fb_app_id` trims existing ones. Cards: a story with the writer's name hidden now shows "सचेत न्यूज़ डेस्क" on cards too (it showed the real name before). Not done, by choice: AMP (not required by Google since 2021), FAQ schema (Google shows it only for a few government/health sites since Aug 2023), meta keywords on list pages and SiteNavigation schema (ignored by Google), video sitemap (no video section yet). |
| Hostinger prep 2026-12-23 | Photos are shrunk on upload to at most 1600 px (Cloudinary free plan lasts about 3–4× longer; test: `a camera-size photo is shrunk…`). Author page fix: it read `?page=` but still had `generateStaticParams`, so the production build failed it with DYNAMIC_SERVER_USAGE (500); dev mode did not show it. Tests were run against a local **production** build (`next build` + `next start`) for this change. Server setup: `docs/20-deployment.md` → Hostinger VPS. |
| Publish all drafts 2026-12-23 | Raghav asked for one button that sends every draft live. Articles list → **Publish all drafts** (Admin / Editor only, `PublishAllButton` in `ArticleListTabs`). Step 1 lists the drafts with tick boxes (the Drafts tab minus scheduled stories; live stories with unpublished edits are never included); step 2 asks "Are you sure?"; then `POST /api/publish-all` (`src/endpoints/publishAll.ts`) publishes them in batches of 5 (max 10 per call, so no server time limit). Normal publish checks apply: an incomplete draft stays a draft and the screen lists why, field by field ("Main image: … · Tags: …"). `GET /api/publish-all` returns the list. Tests: `publish all drafts…` (API) and `Publish all drafts…` (browser, 375 + 1280 px). |
| Topic + author pages 2026-12-23 | Client asked for topic and author pages. Topic pages `/topic/<tag URL>` list every published story with the tag (12 per page), show the tag description, and are noindex / not in the sitemap until the tag has 3 stories (404 with none). Tags got a `slug` (filled from the name; migration fills existing tags; URL change → automatic 301). Author page now shows photo, role, bio, profile links, story count and pages of 20; the story byline shows the author photo. Tests: `topic pages…`, `changing a topic URL…`, `author page…`. |
| Raghav feedback 2026-12-22 | Tags show under every story ("टैग: #…" chips after the body, `ArticleView`); a tap opens `/search?q=<tag>`, and search now also matches tag names (`tags.name`), so it lists every published story with that tag. No tag pages are created, so no thin pages for Google. Integration test: `tags show under the story…`. |
| Raghav feedback 2026-12-21 | Meta Keywords (`newsKeywords`): a pasted comma-separated list becomes separate keywords (`KeywordsField` wraps Payload's chip field; a `beforeValidate` hook in `src/lib/keywords.ts` does the same on save), duplicates dropped; the first 10 go into the page's `news_keywords` tag. Author byline "Raghav Tiwari" created in the CMS and linked to his user. Admin pages send `interactive-widget=resizes-content` (`src/app/(payload)/admin/layout.tsx`), so on Android the keyboard shrinks the page and the Save bar and editor toolbar (Normal / Heading 2) stay visible; `/` in the body opens the Heading 2 / 3 / 4 menu. Body editor also shows a small "Text · H2 · H3 · H4" bar just above the line being edited (`BlockTypePickerFeature`, `src/components/admin/lexical/`): one tap changes that line and the phone keyboard stays open. |
| Raghav feedback 2026-12-20 | Every small story row on the site (home `NewsCard` on phones and `RowN` in category blocks, state card, "ये भी पढ़ें", author page) has the photo on the left, centred on the text, headline 15px. Article body text (`.prose-hi` p / li / blockquote) is the same size as the summary (`.summary-hi`), 18px, and A−/A+ scales both together; sub head H4 18px; the story's main title 27px on a phone (`clamp(27px,5vw,41px)`). The A−/A+ choice is stored as `sn-fs2` so an old A+ choice starts again from the normal size. |
| Banners screen 2026-12-18 | Admin → Banners (`/admin/banners`, `BannersView` + `BannersManager`): tabs Desktop (Left Column 728×90 / 728×180, Right Column 300×50 / 300×250 / 300×600) and Mobile (Center 300×50 / 300×250 / 300×600), one Save for all changes. No Announcement tab (the setting stays in Site Settings, off). One banner per placement, picture size checked before upload, URL, expiry, Active. The `banners` collection itself is hidden from the sidebar |
| Raghav feedback 2026-12-27 (bio) | **Bio** in the user profile (`users.bio`): the person edits it in their own profile, Save copies it to the linked Author profile, the author page shows it; an empty field shows the author's current bio. API test |
| Raghav feedback 2026-12-27 (schedule) | Stories did not go live on schedule: Payload's schedule drawer picks "Unpublish" as default when it thinks there is no newer draft (`defaultType` in `PublishButton`), and the Publish/Unpublish choice was hidden on request, so a scheduled "Unpublish" ran on a draft and nothing happened. Replaced by our own **Schedule** button next to Publish (`src/components/admin/ScheduleButton.tsx`): date + time (IST) → Save → saves the form as a draft, `POST /api/schedule-story` (`src/endpoints/scheduleStory.ts`) runs a trial publish inside a rolled-back transaction (incomplete story refused with the reasons), replaces any earlier schedule and queues Payload's `schedulePublish` job with type **publish**; the window closes and the Scheduled list opens. Remove schedule in the same window. Payload's Publish ▾ menu is hidden (`#action-save-popup`). Tests: API + browser |
| Raghav feedback 2026-12-27 | Red News Flash bar is exactly as wide as the menu items: from होम to the last section (menu and bar share one `w-fit` box in `header/Header.tsx`; the bar uses `w-0 min-w-full` so a long headline never widens it; rounded corners). On a phone the menu scrolls sideways and the bar is the page width. Browser test |
| Raghav 2026-12-31 | (1) Ad not showing: the side banner had expiry "23-01-2017" (typed for 2027); fixed in the database, and now an expiry already over is refused (server `validate` on `expiresAt` + screen check). (2) Banners → **History** tab: every ad with picture, place, link, added when / by, expiry, removed when / by, status; "Remove" keeps the banner (`removedAt`, `removedBy`, `createdBy`; migration `20261231_100244_banner_history`), a new picture starts a new banner. (3) Story editor 📷 Photo / 🎬 Video: the library's "Create New" was not seen as the upload button (no video had ever been uploaded); now a box opens with a big **Upload** button, progress bar, alt + credit, and "Choose an already uploaded …" for the library (`MediaButtonsClient.tsx`). Video upload to Cloudinary checked on the live server. Tests: API, browser |
| Raghav 2026-12-30 (2) | "Any size" ads: Banners screen has an **Any size** tab. Any picture size, shown full width (max 760 px) at its own shape; each ad picks **Desktop + Mobile / Desktop only / Mobile only**, so one upload runs on both. Three spots, several ads stacked in each: inside the story (after the 2nd paragraph), end of the story, top of category / list / author pages; "Show on: Only <category>" works here too (category ads first, then "all pages" ones). Pictures go through next/image, so each screen gets a WebP copy of its own width (98 KB upload → 22 KB on a phone in the test). Placements `any_story_middle`, `any_story_end`, `any_page_top`, field `device` (migration `20261230_104050_any_size_banners`). `FlexBanners.tsx`, `BannersManager.tsx`, `AdSlot.tsx` (`FlexAds`), `ArticleView.tsx`, `StoryList.tsx`, author page. Tests: API, browser |
| Raghav 2026-12-30 | Category banners (Uttarakhand ad): Banners screen has "Show on: All pages / Only <category>"; a banner saved under a category shows only on that category page and its stories and replaces the "All pages" banner of the same size there; the side rail shows one banner per size. Slot notes on the screen now say where each size really shows (home and in-story sizes: not on the website at the moment). `BannersManager.tsx`, `BannersView.tsx`, `AdSlot.tsx`. Tests: API, browser |
| Feedback 2026-12-26 (5) | Empty ad boxes ("ADVERTISEMENT · विज्ञापन की जगह") removed from category, list and author pages; an ad shows only when a real banner runs (`AdSlot.tsx`). Tests: API, browser |
| Feedback 2026-12-26 (4) | Top date bar: the हिन्दी / English links removed (one Hindi edition only); the bar shows only date and time (`header/DateBar.tsx`) |
| Raghav feedback 2026-12-26 (3) | Reddit share button put back on stories (`ShareBar`) |
| Raghav feedback 2026-12-26 (2) | Display Order refused a live story that had a newer unpublished draft ("These stories have unpublished changes"). Now only the order changes (`src/lib/leadFlags.ts`), the draft stays as it is; only never-published stories are refused. API test in `tests/int/api.spec.ts` |
| Raghav list 2026-12-26 | Web: home top = Display Order only (stories no longer drop out when new ones are published; an edit shows at once: client cache 30 s, logo / होम reload); ads off on home and inside stories; caption "caption (credit)"; "ख़बर में कोई ग़लती दिखी?" removed; Reddit share removed; key points from different paragraphs (`keyPointsOf`). CMS: Articles link above Breaking News; after Publish / Send for Approval / tag Save → admin Home (`goHome.ts`, only after the server saved; changed 2026-12-27 to the section's own list: Articles, Breaking News, Tags); Display Order tick boxes + "Add selected", dragged box follows the pointer; bigger photo preview in the form; SEO rows show count / limit; editor toolbar 📷 Photo / 🎬 Video / ▶ YouTube (`MediaButtonsClient.tsx`), MP4 / WebM upload. Names: ताजा खबरें, दिल्ली-NCR, Utility. Tests: unit, API, browser |
| Raghav feedback 2026-12-26 (News Flash page) | Red bar label **NEWS FLASH** (was BREAKING NEWS), no "और N" arrow: the bar links to the new `/news-flash` page (full list with times; breaking stories link to the story). Admin News Flash screen: instruction text removed, Edit / Remove on the headline's line. Tests |
| Raghav feedback 2026-12-26 (Breaking screen) | Breaking News screen trimmed to **Add new** only: the "Breaking stories in the red bar" list (Push / Remove from bar / Delete) and "Add a published story" were removed at his request. `POST /api/breaking` still exists (API test covers it); a breaking story is removed by trashing it from Articles. Push notifications stay on Admin → Push Notifications |
| Raghav feedback 2026-12-26 (News Flash) | News Flash moved to its own screen and sidebar link below Breaking News (`/admin/news-flash`, `NewsFlashView` / `NewsFlashList`), the Breaking News screen keeps only full stories. Red bar: one item at a time, standing still (the scrolling marquee is gone); "और N" opens the rest under the bar (`<details>`, no JavaScript). Browser tests |
| Raghav feedback 2026-12-26 (dashboard) | Count cards opened the wrong lists (Drafts used a filter the list ignores, Scheduled opened all published, Live included finished live blogs); the empty list only offered "Create new Article", so it looked like the article form. Now Drafts → `?status=draft`, Scheduled → `?status=scheduled` (new list view + tab, ids from pending `schedulePublish` jobs via `scheduledArticleIds()` in `src/lib/scheduled.ts`, same source as the count), Live → running live blogs; a list card with 0 is not a link. Pending Approval was shown twice (counts row and stats row); the stats row now shows it only for writers, who have no counts row. Browser test |
| Client 2026-12-26 | **News Flash** (headline only, like a news-flash strip): collection `news-flashes`, top section of the Breaking News screen (Publish flash / Edit / Remove). Runs in the red bar as plain text mixed with breaking stories by time, newest 8; only today's (India time) flashes, so the bar starts empty after 12 am. No News Flash page (client chose red bar only). Tests: `tests/unit/flash.spec.ts`, API test, browser test |
| Raghav feedback 2026-12-25 | Breaking News screen: **Add a published story** (search the newest 100 published stories that are not breaking, **+ Add to Breaking**) and **Remove from bar** per row (unsets `breaking`, the story stays published; Delete still trashes). Uses the existing `POST /api/breaking { id, breaking }`; a story with unpublished changes is refused until it is published. Browser test in `tests/e2e/admin.spec.ts` |
| Raghav feedback 2026-12-17 | URL typed by hand (not made from the title); Schedule shows only date and time; body sub heads H2/H3/H4 (large/medium/small, `.prose-hi` in `styles.css`); Priority checkbox hidden (use Display Order); Articles list = Published by default, `?status=draft` Drafts, Payload Trash tab (`ArticleListTabs`); Breaking = plain list with Push / Delete per row |
| Redirects, subscribers, horoscope | Done (extra) |
| Roles | admin / editor / reporter – see docs/24 |
| Admin look | Navy sidebar, grouped menu, Quick Actions (2026-12-05) |
| Additional category, focus keyphrase, news keywords, OG/Twitter title+description, canonical override, hide author | Done (2026-12-06) |
| Pending Approval | Done: `needsApproval` flag + dashboard card + list filter (kept: interns will write for the site) |
| Banners + announcement bar | Done: `banners` collection (slot × page × category, expiry) + `site-settings.announcement` (2026-12-06) |
| Dashboard: Content Velocity, Avg Time To Publish | Done, plus Pending and Live counts (2026-12-06) |
| Permalink-change redirect | Done automatically (afterChange → 301) (2026-12-06) |
| Edit lock | Payload built-in document locking |

## Not built yet (candidates, in suggested order)
Items 1–4 of the first list (editor fields, banners, featured ranking, dashboard stats) were built on 2026-12-06 (see the table above). Remaining:

5. **Image focus point + source field** on media (we already have alt/caption/credit), **announcement bar** text, **tags manager** (admin-only list; keep no public tag pages) and category brand colour / parent tree.
6. **Roles:** split writer / contributor / distributor if the newsroom grows.

## Deliberately skipped
- **Code Ingestion** (per-post script/CSS): security and Core Web Vitals risk.
- **Date Override** (manual published date): conflicts with the "no fake dates" SEO rule; `publishedAt` is stamped on first publish and `modifiedAt` only via "Significant update".
- **Access Level / paywall:** not needed at launch.
- **Push and newsletter analytics, Election Page / Custom pages (Template Page, Blank Canvas):** later, driven by the client's request. Our `pages` collection already covers simple static pages.

## Deep-dive addendum (second pass, 2026-12-06)
Everything below was read from the live dashboard in a second, exhaustive pass (nothing saved or changed there).

### Posts list (all post types)
- **Left rail "Content Type" list** with a "+" per type (Article, Video, Web Story, Photo Gallery, Live Blog, Custom Content, Newsletter, Election Page, Breaking, L2 Category Bar) and a **Private View → "Created by me"** shortcut.
- **Tabs:** Published / Draft / Pending Approval / Scheduled. Draft list shows *Updated By* (and untitled drafts as "[NoTitle]"). Pending Approval rows have a **Publish** button + schedule-clock + edit + delete + view. Scheduled rows show *Date of Creation* and *Scheduled Time* with reschedule-clock, edit, delete.
- **Search by:** Title / Content / URL. **Filter panel:** Category, Content Type, Content Writers, Contributors. Date-range picker on top.
- **Customise table columns** (drag to reorder, tick to show): Title, Content Type, Categories, Created By, Credits, Page Views, Avg Engagement Time, Word Count, SEO Score, Timeline, Actions. Bulk-select checkboxes exist.
- **Row icons:** star (feature / un-feature), image icon, edit (pencil), view (eye), copy URL (link), ⋮ menu → **Edit Permalink, Duplicate Page, Push Notification, Send Newsletter, Unpublish, Delete**.
- **Live Running Posts strip** above the list for live blogs, with **Update** and **Mark as complete**.

### Live Blog
- Two tabs: **Main Blog** (the article-like form) and **Updates**. Updates = newest-first timeline of entries, each with relative time ("7 minutes ago"), a headline, body text, embedded tweets/videos, and a per-update ⋮ menu; "Create New Update" button.
- **Edit lock:** opening a post someone else is editing shows "Someone else is editing — Take Over / Cancel". (We did **not** take over a colleague's live post.)

### Breaking, L2 Category Bar, Election Page (entity types)
- **Breaking:** Name in English (slug), Title, Primary Category, Content; "Information" box (Created / Last Updated / By).
- **L2 Category Bar:** slug, Heading, repeatable **L2 Topic Item** rows (Topic Name + Topic URL), drag to reorder, "Add New Entry".
- **Election Page** (very rich): slug; Election Name, Total Seats, State Name; toggles for *Live seat update on masthead*, *Party-wise tally with pie chart*, *Prominent candidate tally* (+ heading, short description, repeatable entries), *Party-wise tally* (previous/current year view, repeatable entries, party group config), *Top Story section*, *Phase-wise voting chart* (vote date / result date headings), *Videos section* (filter), *Election News section* (pick articles), *Web Story section* (filter); Meta properties (Disable indexing, meta title, meta description).
- **Custom Content → Blank Page:** Title, English Title, **Response Type** (HTML / JSON / XML / Plain Text / Javascript), code editor. Template Page = simple structured page (see above).

### Web Story editor
- Title, English Title, Meta Description, optional custom thumbnails (portrait + landscape), **Change Template** (3 slide templates: text card with "Read Full Story" button, framed text, text + date/credit line), upload portrait 9:16 slides (≥1080×1920), "Total Slides" counter, same Post Properties and right panel (no Access Controls).

### Categories & tags (details)
- Category list is paged (36 pages in the reviewed account), sortable by name/slug, with a search box. Row actions: edit, **Edit Permalink**, delete.
- **Edit Permalink dialog:** shows current URL, asks for new one; "Older URL will redirect to the new one"; warns it affects homepage categories, RSS feeds and existing references. (Matches our `redirects` plugin approach.)
- Tag list: ID, Name, Slug, search, add, edit, delete.

### Team member profile
- Photo, Email (read-only), Name, Role, **Slug** (author URL). **Additional Details:** Meta Title, Meta Description, **Author Display Order**, **Hide Author on website**, Description (rich text), **Add Social Profile**. **Security:** set password, **Enable Email OTP Verification** (6-digit code on every login, "MFA").
- Team list has MFA filter and role filter; non-admin roles see "Not Allowed" in Actions for others.

### Not viewable with the reviewed account
- Newsletter **Reader Details** (`configurations/readers`) → 403 Access Denied (role permission).
- Adding/editing other members → not allowed for this role.
- Per-type differences between Custom Content / Newsletter / Election Page "+" popovers: Election Page opens its own entity form (above); the popover text is shared UI.

### Additional candidate features for our CMS (from the second pass)
1. **Edit lock** ("X is editing this") + take-over. Payload has document locking (`lockDocuments`) — enable/verify.
2. **Edit Permalink with auto-redirect** on categories/articles (hook that creates a 301 in `redirects` when a slug changes).
3. **Duplicate page**, **Unpublish**, "Created by me" view, saved list columns/filters (Payload list view covers most).
4. **Content Writers / Contributors** roles and filters; author **display order** and **hide author** flags.
5. **Author profile** extras: meta title/description, social links, description (we have bio + social).
6. **Live blog**: "Mark as complete" (our live type has no end state) and newest-first updates (done).
7. **L2 Category Bar** (sub-navigation under a category) and **Election Page** (only if the client wants election coverage).
8. **Blank Page** with response types (use for the ads.txt file, robots, custom feeds; we already generate robots/sitemap/rss in code).
9. **Push notification / Send newsletter** per post (later, needs providers).

## Third pass: remaining gaps closed (2026-12-06)
The items listed as not yet viewed in the earlier passes, read from the live dashboard (view-only).

### Banners (all tabs)
- **Desktop:** Home, Category, Author and Tag pages have **Left Column + Right Column**; **Article Page has only a Right Column**. Left sizes 728×90 / 728×180, right sizes 300×50 / 300×250 / 300×600. Each slot: image, optional URL, optional expiry date; one Save per tab. **Mobile:** one *Center* banner per page type. **Announcement:** text bar (≈65 chars) + URL + expiry.

### Insights (analytics app, separate tab)
- Header: **page views in the last hour**, **active users now**, mini traffic-source list (Direct, Other, Twitter, Instagram…), **page-views graph (current vs previous period)**.
- Tabs **Article / Sources / Categories / Authors**; each row shows page views, number of articles and unique users. Sources include Direct, Internal, Google Search, Google Discover, Twitter, other sites. Period: Today / Yesterday / 7 Days / 30 Days / Custom. Filters: categories, authors.

### Newsletter
- **Groups:** create dialog = Logo, Name, Description (150 chars). **Custom templates:** Single Story / Multi Story; editor = Template Name + HTML-and-inline-CSS code editor with an **Insert Placeholder** list (e.g. publisher website URL, logo, name, accent colour, navbar colour, unsubscribe link). A "Default template" is provided by the system and cannot be edited.
- Header warns when the sending domain lacks DKIM/SPF/DMARC; shows a monthly send quota.

### Push notifications
- The page itself only lists campaigns (subscribers, delivered, CTR; eye icon → delivered + click-through for that campaign). **New campaigns are created from a post's ⋮ menu → Push Notification**, not from this page.

### Categories
- **Content Type** list (a category is bound to one type): Article, Video, Web Story, Gallery, Custom Page, Live Blog, Election Page, Breaking.
- **Smart Rules:** *Include rules* (required) and optional *Exclude rules*, each with Categories, Tags, Authors, Post types.

### Featured posts flow
- In the Published list tick the **star** on a post to feature it; open **Featured Posts**, drag to reorder, **Save**. (Help article: "How to make any article as Featured Posts?".)

### Help & Home
- **Help** = floating support widget (searchable help articles, e.g. Google News Publication Center, Photo Gallery, Navbar configuration, Featured Posts).
- Home tabs: **Announcements** (SEO/Google news and Publive notices), **Product Updates**, **Resources** (SEO how-tos: focus keyphrase, E-E-A-T AI content, "why shouldn't you create tags on the go").
- Product-update titles reveal more features worth copying: **Version History**, **Collaborative Editing**, **Autosave** (drafts with or without titles), **Quick Internal Linking in editor**, **Preview on different devices**, **AI CoPilot with quick prompts**, **Custom Forms**, **reorder homepage categories by drag and drop**, **hide posts from search engines**, **Google Discover headline** (separate from OG title), paid/ad-free subscription.

### Still not viewable (permission or disabled on an empty form)
- Newsletter Reader Details (403). **Access Level** and **Select Schema** dropdowns are disabled on a blank article for this role, so their option lists are unknown. Article **Preview** is disabled until the post has content.

### Extra candidate features (third pass)
1. **Discover headline** field (we already have a separate meta title; add an OG/Discover title).
2. **Preview on device sizes** (Payload live preview with breakpoints).
3. **Version history** (done: drafts/versions) and **collaborative editing / edit lock** (Payload `lockDocuments`).
4. **Quick internal linking** inside the editor (Lexical link to article picker).
5. **Reorder homepage categories** by drag-and-drop (our category `order` field; add drag UI via Payload's sortable list).
6. **Banners** collection/global with per-page slots, expiry and announcement bar.
7. **Smart category** rules (auto-fill a category page by tag/author/type) — optional.
8. **Newsletter groups/templates** — later with a provider (Brevo/MailerLite).
9. **Insights**: live traffic dashboard via GA4 later; not needed in the CMS itself.

## Notes
- Related: `docs/database/collections.md` (our fields), `docs/21-roadmap.md`.
- Ethics: Publive is a commercial product; keep this file to feature notes, no screenshots or copied UI.
