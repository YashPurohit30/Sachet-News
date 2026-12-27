import { APIError, type Access, type CollectionConfig, type TextField, type Where } from 'payload'
import { isEditorOrAdmin, isStaff, publishedOrStaff } from '../access'
import { slugField } from '../fields/slug'
import { scheduledArticleIds } from '../lib/scheduled'
import { refreshArticlePaths } from '../lib/revalidate'
import { logActivity } from '../lib/activity'
import { splitKeywords } from '../lib/keywords'
import { BlocksFeature, FixedToolbarFeature, HeadingFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { YouTubeBlock } from '../blocks/youtube'
import { TweetBlock } from '../blocks/tweet'
import { BlockTypePickerFeature } from '../components/admin/lexical/blockTypePickerFeature'
import { MediaButtonsFeature } from '../components/admin/lexical/mediaButtonsFeature'
import { liveLeadFlags } from '../lib/leadFlags'

/** Writers (role "reporter") get a short form: this hides the extra fields from them. */
const notWriter = ((_: unknown, __: unknown, { user }: { user?: { role?: string } | null } = {}) => user?.role !== 'reporter') as never
// Meta Title / Description are required when a person publishes in the form. The one-click screens (Approve, Display Order, Breaking, send back)
// save stories from code and pass context.skipSeoRequired, so old stories or a writer's story (no SEO yet) never block them.
// Breaking stories never need SEO / Tags: they are published from the short form, and the full form (opened later) keeps them optional.
type Skip = { req?: { context?: Record<string, unknown> }; data?: { breaking?: boolean | null } }
const seoRequired = ((v: unknown, { req, data }: Skip = {}) =>
  (typeof v === 'string' && v.trim()) || data?.breaking || req?.context?.skipSeoRequired ? true : 'Required (SEO).') as never
const hasContent = (n: unknown): boolean => {
  const x = n as { type?: string; text?: string; children?: unknown[]; root?: unknown } | null
  if (!x) return false
  if (x.root) return hasContent(x.root)
  if (x.type === 'text') return !!x.text?.trim()
  if (x.type === 'block' || x.type === 'upload') return true
  return Array.isArray(x.children) && x.children.some(hasContent)
}
// Body and Tags: required to publish from the form (star shown). One-click screens skip it like SEO.
/** Categories hidden from the menu (crime, politics) are not offered in the story form's category lists.
 *  The category a story already has stays in its own list, so old stories open and save as before. (Choice list only: no database lookup,
 *  because an async lookup here changed how Payload reports field errors.) */
const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id?: number | string }).id : v) as number | string | undefined | null
const pickable = (current: unknown): Where => {
  const keep = (Array.isArray(current) ? current : [current]).map(idOf).filter((x) => x !== undefined && x !== null && x !== '') as (number | string)[]
  return { or: [{ showInMenu: { not_equals: false } }, ...(keep.length ? [{ id: { in: keep } }] : [])] }
}
const bodyRequired = ((v: unknown, { req }: Skip = {}) => (hasContent(v) || req?.context?.skipSeoRequired ? true : 'Body is required.')) as never
const tagsRequired = ((v: unknown, { req, data }: Skip = {}) => ((Array.isArray(v) && v.length) || data?.breaking || req?.context?.skipSeoRequired ? true : 'Add at least one tag.')) as never
const DEFAULT_BREAKING_ALT = 'Sachet Today logo (default Breaking image)'
/** A NEW Breaking story uses a very short form: Title, URL, Body, Category (image and summary are filled in). Once published, it opens with all options. */
type FormData = { breaking?: boolean; publishedAt?: string | null } | undefined
const shortForm = (d: FormData) => !!d?.breaking && !d.publishedAt
const notBreaking = ((d: FormData) => !shortForm(d)) as never
const fullForm = ((d: FormData, _: unknown, { user }: { user?: { role?: string } | null } = {}) => user?.role !== 'reporter' && !shortForm(d)) as never
/** Autosave requests carry ?autosave=true: they must not fill the activity log or refresh the website cache. */
const isAutosave = (req: { query?: Record<string, unknown> }) => String(req.query?.autosave) === 'true'

/**
 * One collection, two post types:
 *  - article: normal story
 *  - live:    live blog (timeline of short updates) -> LiveBlogPosting schema
 * Public URL: /{category.slug}/{slug}   (clean, lowercase, English, stable)
 */
export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'Article', plural: 'Articles' },
  defaultSort: '-publishedAt',
  admin: {
    useAsTitle: 'title',
    group: 'Content Creation',
    // "Preview" button: shows the saved draft exactly as readers will see it (staff only, not indexed).
    preview: (doc, { req }) => (doc?.id ? `${new URL(req.url ?? 'http://localhost').origin}/preview/${doc.id}` : null),
    components: { edit: { PublishButton: '@/components/admin/PublishControls' }, beforeListTable: ['@/components/admin/ArticleListTabs'] },
    defaultColumns: ['title', 'type', 'category', 'author', '_status', 'needsApproval', 'publishedAt', 'rowActions'],
    listSearchableFields: ['title', 'slug', 'summary'],
    // Newest published story on top (Raghav 2026-12-27). See the beforeOperation hook for why editing never moves a row.
    // Opening "Create" makes an empty draft at once (autosave). Hide those until a title is typed.
    // All Articles = published only; Drafts (?status=draft) and Scheduled (?status=scheduled) are their own views; Trash is Payload's Trash tab.
    baseListFilter: async ({ req }): Promise<Where> => {
      const q = (req?.query ?? {}) as Record<string, unknown>
      if (q.trash === 'true') return { title: { exists: true } }
      if (q.status === 'scheduled') {
        const ids = await scheduledArticleIds(req.payload)
        return { and: [{ title: { exists: true } }, { id: { in: ids.length ? ids : [-1] } }] }
      }
      // The list reads the newest version, so a LIVE story with unpublished edits looks like a draft. It is still on the website: keep it under Published.
      const edited = await req.payload.find({ collection: 'articles', draft: true, where: { _status: { equals: 'draft' } }, pagination: false, depth: 0, select: { title: true }, overrideAccess: true })
      const live = edited.docs.length
        ? (await req.payload.find({ collection: 'articles', where: { and: [{ id: { in: edited.docs.map((d) => d.id) } }, { _status: { equals: 'published' } }] }, pagination: false, depth: 0, select: { title: true }, overrideAccess: true })).docs.map((d) => d.id)
        : []
      const status: Where[] =
        q.status === 'draft'
          ? [{ _status: { equals: 'draft' } }, ...(live.length ? [{ id: { not_in: live } }] : [])]
          : [{ or: [{ _status: { equals: 'published' } }, ...(live.length ? [{ id: { in: live } }] : [])] }]
      return { and: [{ title: { exists: true } }, ...status] }
    },
  },
  trash: true, // delete = move to Trash (restorable from the list's Trash tab); editors/admins only
  access: {
    // Writers see published stories + their own; editors/admins see everything.
    read: (({ req }) => {
      const u = req.user as { id: number | string; role?: string } | null
      if (!u) return { _status: { equals: 'published' } } as Where
      if (u.role === 'reporter') return { or: [{ _status: { equals: 'published' } }, { createdBy: { equals: u.id } }] } as Where
      return true
    }) as Access,
    create: isStaff, // reporters can create drafts
    // Writers may edit only their own stories.
    update: (({ req }) => {
      const u = req.user as { id: number | string; role?: string } | null
      if (!u) return false
      return u.role === 'reporter' ? ({ and: [{ createdBy: { equals: u.id } }, { _status: { not_equals: 'published' } }] } as Where) : true
    }) as Access,
    delete: isEditorOrAdmin,
  },
  versions: { drafts: { autosave: { interval: 3000, showSaveDraftButton: true }, schedulePublish: true }, maxPerDoc: 25 }, // drafts save themselves every few seconds
  hooks: {
    // Stable list order (Raghav 2026-12-27: "edit karne ke baad khabar upar aa jaati hai"). The admin list reads the
    // versions table, and when the chosen sort ties (every row "Published", every "Pending approval: false") Payload's
    // hidden fallback is "version saved last", so each edit pushed the story to the top. Every list sort now ends with
    // newest publish time, then newest created story: an edit never changes a row's place.
    beforeOperation: [
      ({ args, operation }) => {
        const given = operation === 'read' && args && 'sort' in args ? (args.sort as string | string[] | undefined) : undefined
        if (!given) return args
        const sort: string[] = Array.isArray(given) ? [...given] : String(given).split(',').filter(Boolean)
        for (const extra of ['-publishedAt', '-createdAt'])
          if (!sort.some((f) => f.replace(/^-/, '') === extra.slice(1))) sort.push(extra)
        return { ...args, sort }
      },
    ],
    beforeValidate: [
      // Breaking stories: only "Add new" on the Breaking News screen (link ...create?breaking=1, editor/admin only) makes one.
      // The story then gets the default Breaking image and uses its title as the summary. Normal articles are never affected.
      async ({ data, originalDoc, req, operation }) => {
        if (!data) return data
        const role = (req.user as { role?: string } | null)?.role
        const asked = (req as unknown as { searchParams?: URLSearchParams }).searchParams?.get('breaking') === '1' || String((req.query as Record<string, unknown> | undefined)?.breaking) === '1'
        if (operation === 'create' && role !== 'reporter' && asked) data.breaking = true
        const breaking = data.breaking ?? originalDoc?.breaking
        if (!breaking) return data
        const title = data.title ?? originalDoc?.title
        // Summary follows the title until somebody writes their own in the full form.
        const summary = data.summary ?? originalDoc?.summary
        if (title && (!summary || summary === String(originalDoc?.title ?? '').slice(0, 300))) data.summary = String(title).slice(0, 300)
        if (!data.heroImage && !originalDoc?.heroImage) {
          const settings = await req.payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })
          let img = settings.breakingImage
          if (!img) {
            // No default chosen yet: use the Sachet logo image (made once, then saved in Site Settings; change it there any time).
            const found = await req.payload.find({ collection: 'media', where: { alt: { equals: DEFAULT_BREAKING_ALT } }, limit: 1, depth: 0, overrideAccess: true })
            let id = found.docs[0]?.id
            if (!id) {
              const { ogImage } = await import('@/lib/brand/marks')
              const buf = Buffer.from(await ogImage().arrayBuffer())
              const made = await req.payload.create({
                collection: 'media',
                data: { alt: DEFAULT_BREAKING_ALT, credit: 'Sachet Today' },
                file: { data: buf, mimetype: 'image/png', name: 'sachet-logo-breaking.png', size: buf.length },
                overrideAccess: true,
              })
              id = made.id
            }
            await req.payload.updateGlobal({ slug: 'site-settings', data: { breakingImage: id }, overrideAccess: true })
            img = id
          }
          if (img) data.heroImage = typeof img === 'object' ? img.id : img
        }
        return data
      },
    ],
    beforeChange: [
      // Display Order (featured / featuredRank) is set only by the Display Order screen, straight on the live row
      // (src/lib/leadFlags.ts). A story form keeps the values it had when it was opened, so a later save, autosave or
      // publish keeps the live ones instead of putting back an old order.
      async ({ data, originalDoc, req, operation }) => {
        if (operation === 'update' && originalDoc?.id) {
          const live = await liveLeadFlags(req.payload, originalDoc.id)
          if (live) {
            data.featured = live.featured
            data.featuredRank = live.featuredRank
          }
          return data
        }
        // New story created with Priority ticked (seed / API) -> goes to the end of Display Order.
        if (data.featured === false) data.featuredRank = null
        else if (data.featured && !data.featuredRank && !originalDoc?.featuredRank) {
          const last = await req.payload.find({ collection: 'articles', where: { and: [{ featured: { equals: true } }, { id: { not_equals: originalDoc?.id ?? 0 } }] }, sort: '-featuredRank', limit: 1, depth: 0, select: { featuredRank: true }, overrideAccess: true })
          const next = (last.docs[0]?.featuredRank ?? last.totalDocs) + 1
          if (next > 20) throw new APIError('Display Order is full (max 20 top stories). Remove one in Display Order first.', 400)
          data.featuredRank = next
        }
        return data
      },
      ({ data, originalDoc, req, operation }) => {
        const role = (req.user as { role?: string } | null)?.role
        if (operation === 'create' && req.user && !data.createdBy) data.createdBy = req.user.id
        // Reporters may only save drafts; their "Publish" = "Send for approval" (Publive-style Pending Approval).
        if (role === 'reporter' && data._status === 'published') {
          data._status = 'draft'
          data.needsApproval = true
          data.reviewStatus = 'none' // resubmitted after a revision request
        }
        // An editor/admin publishing clears the approval flag.
        if (role !== 'reporter' && data._status === 'published') data.needsApproval = false
        // First publish -> stamp publishedAt (never changed afterwards: no fake dates).
        if (data._status === 'published' && !data.publishedAt && !originalDoc?.publishedAt) {
          data.publishedAt = new Date().toISOString()
        }
        // "Significant update" checkbox -> stamp modifiedAt (dateModified), then reset the box.
        if (data.markUpdated) {
          data.modifiedAt = new Date().toISOString()
          data.markUpdated = false
        }
        return data
      },
    ],
    afterChange: [
      // NOTE (2026-12-22): there used to be a hook here that deleted "empty" drafts (no title) when the same person opened
      // Create again. It looked at the main table, but Payload writes draft saves only to the versions table, so a fully
      // written, never-published draft still has no title there and was deleted for good. Removed: nothing deletes drafts
      // automatically any more. Empty drafts stay hidden from the list (baseListFilter) and harm nothing.
      // Activity log: who did what.
      async ({ doc, previousDoc, req, operation }) => {
        if (req.context?.skipRevalidate || req.context?.skipLog) return
        if (operation === 'update' && isAutosave(req)) return
        if (!doc.title) return // empty draft made by opening the Create page
        const wasPublished = previousDoc?._status === 'published'
        let action = 'edited'
        const trashed = (d: { deletedAt?: string | null } | undefined) => !!d?.deletedAt
        if (trashed(doc) !== trashed(previousDoc) && operation === 'update') action = trashed(doc) ? 'moved to trash' : 'restored'
        else if (operation === 'create') action = 'created'
        else if (doc._status === 'published' && !wasPublished) action = previousDoc?.needsApproval ? 'approved & published' : 'published'
        else if (doc.needsApproval && !previousDoc?.needsApproval) action = 'sent for approval'
        else if (doc._status === 'draft' && !wasPublished) action = 'saved draft'
        await logActivity(req.payload, action, doc, req.user as never)
      },
      // Instant cache refresh of the story, its categories, home, latest, sitemaps and RSS (published or unpublished).
      async ({ doc, previousDoc, req }) => {
        if (req.context?.skipRevalidate || isAutosave(req)) return // bulk reorder refreshes once at the end; autosave is only a draft
        if (doc._status === 'published' || previousDoc?._status === 'published') await refreshArticlePaths(req.payload, [doc, previousDoc].filter(Boolean))
      },
      // Permalink changed on a live story (slug or primary category) -> automatic 301 from the old URL,
      // pointing at the article itself (a reference, so later changes never create redirect chains).
      async ({ doc, previousDoc, req }) => {
        if (doc._status !== 'published' || previousDoc?._status !== 'published') return
        const catId = (c: unknown) => (c && typeof c === 'object' ? (c as { id: number }).id : (c as number))
        if (doc.slug === previousDoc.slug && catId(doc.category) === catId(previousDoc.category)) return
        try {
          const old = await req.payload.findByID({ collection: 'categories', id: catId(previousDoc.category), depth: 0, req })
          const from = `/${old.slug}/${previousDoc.slug}`
          const exists = await req.payload.find({ collection: 'redirects', where: { from: { equals: from } }, limit: 1, depth: 0, req })
          if (exists.totalDocs) return
          await req.payload.create({ collection: 'redirects', req, data: { from, type: '301', to: { type: 'reference', reference: { relationTo: 'articles', value: doc.id } } } })
          req.payload.logger.info(`301 redirect created: ${from} -> article ${doc.id}`)
        } catch (e) {
          req.payload.logger.error(`auto-redirect failed for article ${doc.id}: ${String(e)}`)
        }
      },
    ],
    afterDelete: [async ({ doc, req }) => refreshArticlePaths(req.payload, [doc])],
  },
  fields: [
            { name: 'title', type: 'text', required: true, label: 'Title', admin: { description: 'Precise, not sensational. Keep key search words (e.g. IND vs ENG, Sensex) in Latin script.' } },
            {
              ...slugField(),
              label: 'URL',
              admin: { components: { Field: '@/components/admin/SlugField' } },
            } as TextField,
            { name: 'summary', type: 'textarea', required: true, maxLength: 300, label: 'Summary', admin: { condition: notBreaking } },
            {
              name: 'heroImage',
              type: 'upload',
              relationTo: 'media',
              filterOptions: { mimeType: { contains: 'image' } }, // photos only (videos are for inside the story)
              // Required when an editor/admin PUBLISHES (Google News / Discover need a large image).
              // Drafts, and a reporter's "send for approval", may go without it – the editor adds the photo.
              validate: (value: unknown, { req, data }: { req: { user?: unknown }; data: { _status?: string } }) => {
                const role = (req.user as { role?: string } | null)?.role
                if (!value && data?._status === 'published' && role !== 'reporter') return 'Main image is required before publishing.'
                return true
              },
              label: 'Image (required to publish)',
              admin: { condition: notBreaking, description: 'Size 1280×720 px (16:9 landscape). Original or licensed, with alt + credit.' },
            },
            {
              name: 'body',
              type: 'richText',
              label: 'Body',
              required: true,
              validate: bodyRequired,
              editor: lexicalEditor({ features: ({ defaultFeatures }) => [...defaultFeatures.filter((f) => f.key !== 'heading'), FixedToolbarFeature(), // always visible: on a phone the pop-up toolbar is hard to find
                 HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }), BlockTypePickerFeature(), MediaButtonsFeature(), BlocksFeature({ blocks: [YouTubeBlock, TweetBlock] })] }),
              admin: { condition: (_, s) => s?.type !== 'live', description: 'Put the key facts (who/what/where/when) in the first paragraph.' },
            },
            { name: 'bodyCount', type: 'ui', admin: { condition: (_, s) => s?.type !== 'live', components: { Field: '@/components/admin/BodyCount' } } },
            {
              name: 'liveIntro',
              type: 'richText',
              label: 'Live intro (optional)',
              admin: { condition: (_, s) => s?.type === 'live' },
            },
            {
              name: 'liveUpdates',
              type: 'array',
              label: 'Live updates (newest is shown first)',
              admin: { condition: (_, s) => s?.type === 'live', initCollapsed: false },
              labels: { singular: 'Update', plural: 'Updates' },
              fields: [
                { name: 'postedAt', type: 'date', required: true, defaultValue: () => new Date().toISOString(), admin: { date: { pickerAppearance: 'dayAndTime' } } },
                { name: 'text', type: 'textarea', required: true },
                { name: 'image', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'image' } } },
              ],
            },
            {
              name: 'sources',
              type: 'array',
              label: 'Sources / references',
              admin: { hidden: true, description: 'Link primary documents, official statements, data (builds trust).' },
              fields: [
                { name: 'label', type: 'text', required: true },
                { name: 'url', type: 'text' },
              ],
            },
            {
              name: 'corrections',
              type: 'array',
              label: 'Corrections / clarifications',
              admin: { hidden: true, description: 'Shown at the end of the story (see Correction Policy).' },
              fields: [
                { name: 'note', type: 'textarea', required: true },
                { name: 'date', type: 'date', required: true, defaultValue: () => new Date().toISOString() },
              ],
            },
            {
              name: 'factCheck',
              type: 'group',
              label: 'Fact-check (only for genuine fact-check stories)',
              admin: { hidden: true, description: 'Fill ALL of claim + rating only if this story fact-checks a specific claim. Leave empty otherwise.' },
              fields: [
                { name: 'claim', type: 'textarea', label: 'Claim checked' },
                { name: 'claimant', type: 'text', label: 'Who made the claim' },
                { name: 'rating', type: 'select', label: 'Verdict', options: [{ label: 'True', value: 'true' }, { label: 'False', value: 'false' }, { label: 'Misleading', value: 'misleading' }, { label: 'Partly true', value: 'partly' }, { label: 'Unproven', value: 'unproven' }] },
              ],
            },
    { name: 'category', type: 'relationship', relationTo: 'categories', required: true, index: true, label: 'Primary Category', admin: { allowCreate: false, allowEdit: false, description: 'Decides the URL and breadcrumb.' },
      filterOptions: ({ data }) => pickable(data?.category) },
    {
      name: 'additionalCategories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      index: true,
      label: 'Secondary Category',
      admin: { allowCreate: false, allowEdit: false, condition: fullForm, description: 'Story also appears on these category pages (URL stays the primary one).' },
      filterOptions: ({ data }) => {
        const own = idOf(data?.category)
        return { and: [pickable(data?.additionalCategories), ...(own ? [{ id: { not_equals: own } }] : [])] }
      },
    },
            { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true, required: true, validate: tagsRequired, label: 'Tags', admin: { allowCreate: false, allowEdit: false, condition: fullForm, description: 'Pick tags (create new ones under Tags).' } },
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'authors',
      required: true,
      index: true,
      label: 'Author',
      // Preselected = the desk byline ("News Desk") so editors only change it when a named reporter wrote the story.
      defaultValue: async ({ req }: { req: { user?: { authorProfile?: unknown } | null; payload: { find: (a: unknown) => Promise<{ docs: { id: number | string }[] }> } } }) => {
        const mine = req.user?.authorProfile
        if (mine) return typeof mine === 'object' ? (mine as { id: number | string }).id : (mine as number | string)
        const name = (req.user as { name?: string } | null)?.name?.trim()
        if (name) {
          const own = await req.payload.find({ collection: 'authors', where: { name: { equals: name } }, limit: 1, depth: 0 })
          if (own.docs[0]) return own.docs[0].id
        }
        const { docs } = await req.payload.find({ collection: 'authors', where: { isDesk: { equals: true } }, limit: 1, depth: 0, sort: 'createdAt' })
        return docs[0]?.id
      },
      admin: { allowCreate: false, allowEdit: false, condition: fullForm, description: 'Default = your own name (Team → Users → Author profile, or an Author with the same name). Otherwise the news desk.' },
    },
            {
              type: 'collapsible',
              label: 'SEO *',
              admin: { initCollapsed: false, condition: fullForm }, // open by default: nobody has to keep expanding it
              fields: [
                { name: 'metaTitle', type: 'text', label: 'Meta Title', required: true, validate: seoRequired, maxLength: 60, admin: { description: 'Required. Up to 60 characters.' } },
                { name: 'metaDescription', type: 'textarea', label: 'Meta Description', required: true, validate: seoRequired, maxLength: 160, admin: { description: 'Required. Up to 160 characters.' } },
                {
                  name: 'newsKeywords',
                  type: 'text',
                  hasMany: true,
                  label: 'Meta Keywords',
                  // a comma-separated line pasted as one entry is split into separate keywords (also on save)
                  hooks: { beforeValidate: [({ value }) => (Array.isArray(value) ? splitKeywords(value) : value)] },
                  admin: { description: 'Type or paste keywords separated by commas. No need to press Enter: they are kept when you click anywhere else. They go into the page keywords tag (with the tags) and the first 10 into news_keywords.', components: { Field: '@/components/admin/KeywordsField' } },
                },
                { name: 'noindex', type: 'checkbox', defaultValue: false, label: 'Exclude from search engines (hide from Google, e.g. PR copy)' },
              ],
            },
            { name: 'ogImage', admin: { hidden: true }, type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'image' } }, label: 'Social share image (optional)' },
            { name: 'titleEn', type: 'text', label: 'English title (optional)', admin: { hidden: true, description: 'For English search. Used as alternative headline in structured data; not shown as the main title.' } },
            { name: 'focusKeyphrase', type: 'text', label: 'Focus keyphrase', admin: { hidden: true, description: 'The main search phrase this story should rank for (e.g. "Gold Price Today"). Internal guide – use it in the headline, summary and first paragraph.' } },
            {
              type: 'collapsible',
              label: 'Social share text (optional)',
              admin: { hidden: true, initCollapsed: true, description: 'Empty = meta title / description are used.' },
              fields: [
                { name: 'ogTitle', type: 'text', maxLength: 110, label: 'Facebook / WhatsApp / Discover title' },
                { name: 'ogDescription', type: 'textarea', maxLength: 200, label: 'Facebook / WhatsApp description' },
                { name: 'twitterTitle', type: 'text', maxLength: 70, label: 'X (Twitter) title' },
                { name: 'twitterDescription', type: 'textarea', maxLength: 200, label: 'X (Twitter) description' },
              ],
            },
            {
              name: 'canonicalUrl',
              type: 'text',
              label: 'Canonical URL override (rare)',
              admin: { hidden: true, description: 'Leave EMPTY. Only for a story first published elsewhere (syndicated copy) – paste that original full https:// URL.' },
              validate: (v: string | null | undefined) => !v || /^https:\/\/[^\s]+$/.test(v) || 'Must be a full https:// URL',
            },

    // ---- sidebar ----
    { name: 'type', type: 'select', required: true, defaultValue: 'article', admin: { position: 'sidebar', condition: fullForm }, options: [{ label: 'Article', value: 'article' }, { label: 'Live', value: 'live' }] },
    {
      name: 'liveEnded',
      type: 'checkbox',
      defaultValue: false,
      label: 'Live coverage finished (Mark as complete)',
      admin: { position: 'sidebar', condition: (_, s) => s?.type === 'live', description: 'Removes the LIVE badge; Google gets the end time (coverageEndTime).' },
    },
    { name: 'seoChecklist', type: 'ui', admin: { position: 'sidebar', condition: notBreaking, components: { Field: '@/components/admin/SeoChecklist' } } },
    { name: 'rowActions', type: 'ui', label: 'Actions', admin: { components: { Field: '@/components/admin/NoField', Cell: '@/components/admin/ArticleRowMenu' } } },
    { name: 'breakingCrumb', type: 'ui', admin: { position: 'sidebar', components: { Field: '@/components/admin/BreakingCrumb' } } },
    { name: 'createdBy', type: 'relationship', relationTo: 'users', index: true, admin: { hidden: true } },
    {
      name: 'reviewStatus',
      type: 'select',
      defaultValue: 'none',
      label: 'Review status',
      options: [{ label: '—', value: 'none' }, { label: 'Revision required', value: 'revision' }, { label: 'Rejected', value: 'rejected' }],
      admin: { position: 'sidebar', readOnly: true, condition: (_, s) => Boolean(s?.reviewStatus) && s.reviewStatus !== 'none' },
    },
    { name: 'reviewNote', type: 'textarea', label: 'Editor note to writer', admin: { position: 'sidebar', readOnly: true, condition: (_, s) => !!s?.reviewNote } },
    { name: 'reviewControls', type: 'ui', admin: { position: 'sidebar', components: { Field: '@/components/admin/ReviewBox' } } },
    {
      name: 'needsApproval',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: 'Pending approval',
      admin: { hidden: true, position: 'sidebar', description: 'Set automatically when a reporter clicks Publish. Cleared when an editor publishes.' },
    },
    { name: 'editedBy', type: 'relationship', relationTo: 'authors', label: 'Edited by (optional)', admin: { hidden: true, position: 'sidebar' } },
    { name: 'hideAuthor', type: 'checkbox', defaultValue: false, label: 'Show as "Sachet Today Desk" (hide reporter name)', admin: { hidden: true, position: 'sidebar', description: 'For desk/agency-based copy. Byline + schema then credit the organisation.' } },
    {
      name: 'contentLabel',
      type: 'select',
      defaultValue: 'staff',
      required: true,
      admin: { hidden: true, position: 'sidebar', description: 'Readers must be able to tell these apart.' },
      options: [
        { label: 'Staff reporting', value: 'staff' },
        { label: 'Agency copy', value: 'agency' },
        { label: 'Opinion', value: 'opinion' },
        { label: 'Sponsored', value: 'sponsored' },
        { label: 'Reader submitted', value: 'ugc' },
      ],
    },
    {
      type: 'row',
      admin: { position: 'sidebar' },
      fields: [
        { name: 'breaking', type: 'checkbox', label: 'Breaking', defaultValue: false, admin: { hidden: true } }, // set from the Breaking News screen
        { name: 'trending', type: 'checkbox', label: 'Trending', defaultValue: false, admin: { hidden: true } },
      ],
    },
    // Priority = Lead = a top story of the home slider. Same flag as the Display Order screen: tick it here and the story joins the
    // end of Display Order (then move it up/down there); untick it and it leaves. Editors/admins only, never on Breaking stories.
    {
      name: 'featured',
      type: 'checkbox',
      label: 'Priority (top story)',
      defaultValue: false,
      access: { update: ({ req }) => (req.user as { role?: string } | null)?.role !== 'reporter' },
      admin: { hidden: true, position: 'sidebar', description: 'Set from the Display Order screen (not shown in the story form).' },
    },
    {
      name: 'featuredRank',
      type: 'number',
      min: 1,
      max: 20,
      label: 'Lead position (1 = first slide)',
      admin: { hidden: true, position: 'sidebar', condition: (_, s) => !!s?.featured, description: 'Order of Lead stories in the home slider.' },
    },
    { name: 'videoUrl', type: 'text', label: 'YouTube URL', admin: { hidden: true, position: 'sidebar' } }, // videos go inside the body
    { name: 'publishedAt', type: 'date', index: true, admin: { hidden: true, position: 'sidebar', date: { pickerAppearance: 'dayAndTime' }, description: 'Set automatically on first publish. Not changed later.' } },
    { name: 'modifiedAt', type: 'date', admin: { hidden: true, position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' }, description: 'Public "updated" time. Only changes when you tick the box below.' } },
    { name: 'markUpdated', type: 'checkbox', defaultValue: false, label: 'Significant update (changes the public updated time)', admin: { hidden: true, position: 'sidebar' } },
  ],
}
