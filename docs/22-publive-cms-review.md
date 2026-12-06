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
| Tags | Partly: internal text keywords only; no tag manager, **no public tag pages** (SEO rule) |
| Credits (authors) / Published By | Done: `author` + `editedBy` (single each) |
| Fact-check | Done (extra): `factCheck` + ClaimReview |
| Sources / corrections / content label | Done (extra, trust & E-E-A-T) |
| Breaking, Featured (lead) flags | Done as checkboxes (no ranking) |
| Live Blog, Web Story, Video embed | Done (Live type, `web-stories`, YouTube embed) |
| Schedule, drafts | Done (`schedulePublish`, drafts) |
| Redirects, subscribers, horoscope | Done (extra) |
| Roles | admin / editor / reporter (reporter cannot publish) |
| Admin look | Navy sidebar, grouped menu, Quick Actions (2026-12-05) |

## Not built yet (candidates, in suggested order)
1. **Editor fields:** additional category, focus keyphrase, date override, meta keywords + news keywords, OG/Twitter title+description, "Send for approval" status (Pending Approval tab).
2. **Banners:** page-wise ad/banner slots with image, URL, expiry (ties into the ad-slot plan in `CLAUDE.md` §8).
3. **Featured ranking:** ordered list of lead stories instead of a checkbox.
4. **Dashboard stats:** posts in last 30 days, average time to publish.
5. **Image focus point + source field** on media (we already have alt/caption/credit), **announcement bar** text, **tags manager** (admin-only list; keep no public tag pages) and category brand colour / parent tree.
6. **Roles:** split writer / contributor / distributor if the newsroom grows.

## Deliberately skipped
- **Code Ingestion** (per-post script/CSS): security and Core Web Vitals risk.
- **Access Level / paywall:** not needed at launch.
- **Push and newsletter analytics, Election Page / Custom pages (Template Page, Blank Canvas):** later, driven by the client's request. Our `pages` collection already covers simple static pages.

## Notes
- Related: `docs/database/collections.md` (our fields), `docs/21-roadmap.md`.
- Ethics: Publive is a commercial product; keep this file to feature notes, no screenshots or copied UI.
