# 24 Client requirements – roles, article form, banners (Raghav, 2026-12-07)

Source: Raghav's WhatsApp list + Publive (News Nation) screenshots in `docs/reference/`. Status column = state in this repo.

## Roles (3)
| | Admin | Editor | Writer / Intern (`reporter`) |
|---|---|---|---|
| Home dashboard, Breaking news | yes | yes | – |
| Posts: article, live blog | yes | yes | yes (full writing rights) |
| **Publish** | yes | yes | **no – "Send for approval"** (saved as draft, flagged Pending Approval) |
| Pending approval queue | yes | yes (approves = publishes) | – |
| Display order (priority of top news) | yes | yes | – |
| Media library, Categories, Tags | yes | yes | media: upload only |
| Banners | **yes** | no | no |
| Push notification (later) | yes | yes | no |
| Team (users) | **yes** | no | no |
| Web story (later) | yes | yes | – |

Implemented in `src/access.ts` (+ `admin.hidden` menus per role). The role dropdown is only editable by admin. Why three roles: Raghav will offer internships to college students – their copy must be approved before it goes live. Add accounts with `scripts/add-user.ts` (hidden password, login-checked).

## Article form (Raghav's list → field)
Title (`title`) · URL (`slug`) · Summary · Image (`heroImage`, required to publish) · Body · Primary category · Secondary category (`additionalCategories`) · Tags (`tags`, internal keywords) · Author (`author`; **TODO: default author preselected**) · Meta title · Meta description · Meta keywords (`newsKeywords`) · "Exclude from search engines" (`noindex`, for PR copies) · Publish / Draft / Scheduled (Payload drafts + `schedulePublish`).
Live blog = same form + live on/off (`type: live`, `liveEnded` ends it).

## Banners – Publive model (screenshots) – BUILT 2026-12-09 (placement select: device · column · size; pages home/category/article/author/list; image + URL + start/expiry + priority). Desktop-Left = main column (728×90 top, 728×180 middle/inside story), Mobile-Center = 300×50 top / 300×250 middle / 300×600 inside story, Desktop-Right = side rail on story + list pages (≥1024px; not on Home). Announcement bar stays in Site settings. Old columns slot/mobile_image_id/desktop_image_id still in DB (drop in a later cleanup migration).
- Tabs: **Desktop / Mobile / Announcement**.
- Page types: Home, Category, Article, Author, Tag (we have no tag pages → Home, Category, Article, Author).
- Desktop: **Left column** sizes 728×90 or 728×180; **Right column** sizes 300×50, 300×250, 300×600. Mobile: **Center** 300×50, 300×250 or 300×600.
- Each slot: image, optional URL, optional expiry date, Save.
- Announcement: text (recommended 65 chars) + optional URL + expiry (we have this in Site settings, 90 chars).
- Publive "All Posts" list shows columns: Title, Categories, Credits (author), Page Views, Word Count, **SEO Score**, Timeline (created → updated), Actions. The Publish button has a ⋮ menu: Send For Approval, Schedule.

## Open items from this list
1. Banner redesign to the Publive model above.
2. Push notification (OneSignal).
3. "Display order" screen: drag/number the top N stories (we have `featuredRank` on each article).
4. Default author on new articles; SEO score + word count columns in the posts list.
5. "Articles should show on the home page from CMS" – clarify with Raghav (home already lists published stories; lead slider = featured/breaking by `featuredRank`).
