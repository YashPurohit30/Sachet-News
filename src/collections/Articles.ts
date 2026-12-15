import type { Access, CollectionConfig, TextField, Where } from 'payload'
import { isEditorOrAdmin, isStaff, publishedOrStaff } from '../access'
import { slugField } from '../fields/slug'
import { refreshArticlePaths } from '../lib/revalidate'
import { logActivity } from '../lib/activity'
import { BlocksFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
import { YouTubeBlock } from '../blocks/youtube'
import { slugify } from '../lib/slugify'

/** Editors, writers and every Breaking story use the short form: Title, URL, Body, Category.
 *  Summary and image are filled in automatically. Only the admin sees the full form. */
type Cu = { user?: { role?: string } | null }
const isShort = (d: { breaking?: boolean } | undefined, user?: { role?: string } | null) => !!d?.breaking || user?.role !== 'admin'
/** Shown only in the full form (admin, normal story): Summary, Image, Secondary Category, Tags, Author, SEO. */
const notShort = ((d: { breaking?: boolean } | undefined, _: unknown, { user }: Cu = {}) => !isShort(d, user)) as never
/** Article / Live picker: admin and editor, never on Breaking stories. */
const typePicker = ((d: { breaking?: boolean } | undefined, _: unknown, { user }: Cu = {}) => (user?.role === 'admin' || user?.role === 'editor') && !d?.breaking) as never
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
  admin: {
    useAsTitle: 'title',
    group: 'Content Creation',
    // "Preview" button: shows the saved draft exactly as readers will see it (staff only, not indexed).
    preview: (doc, { req }) => (doc?.id ? `${new URL(req.url ?? 'http://localhost').origin}/preview/${doc.id}` : null),
    components: { edit: { PublishButton: '@/components/admin/PublishControls' } },
    defaultColumns: ['title', 'type', 'category', 'author', '_status', 'needsApproval', 'publishedAt'],
    listSearchableFields: ['title', 'slug', 'summary'],
    // Opening "Create" makes an empty draft at once (autosave). Hide those until a title is typed.
    baseListFilter: () => ({ title: { exists: true } }),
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
    beforeValidate: [
      // Breaking stories: only "New story" on the Breaking News screen (link ...create?breaking=1, editor/admin only) makes one.
      // Short-form stories (Breaking, and everything an editor or writer writes) get the default image and a summary made from the title.
      async ({ data, originalDoc, req, operation }) => {
        if (!data) return data
        const role = (req.user as { role?: string } | null)?.role
        const asked = (req as unknown as { searchParams?: URLSearchParams }).searchParams?.get('breaking') === '1' || String((req.query as Record<string, unknown> | undefined)?.breaking) === '1'
        if (operation === 'create' && role !== 'reporter' && asked) data.breaking = true
        const breaking = data.breaking ?? originalDoc?.breaking
        if (!isShort({ breaking }, { role })) return data
        const title = data.title ?? originalDoc?.title
        if (title) {
          // keep a summary the admin wrote by hand; refresh only an empty or title-made one
          const current = data.summary ?? originalDoc?.summary
          const madeFromTitle = !current || current === String(originalDoc?.title ?? '').slice(0, 300)
          if (breaking || madeFromTitle) data.summary = String(title).slice(0, 300)
        }
        if (!data.heroImage && !originalDoc?.heroImage) {
          const settings = await req.payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })
          const img = settings.breakingImage
          if (img) data.heroImage = typeof img === 'object' ? img.id : img
        }
        return data
      },
    ],
    beforeChange: [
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
      // Opening "Create" leaves an empty draft behind if nothing is typed: remove this person's old empty drafts (older than 10 min).
      async ({ doc, req, operation }) => {
        if (operation !== 'create' || !req.user || req.context?.skipLog) return
        try {
          await req.payload.delete({
            collection: 'articles',
            where: { and: [{ createdBy: { equals: req.user.id } }, { title: { exists: false } }, { id: { not_equals: doc.id } }, { createdAt: { less_than: new Date(Date.now() - 10 * 60_000).toISOString() } }] },
            overrideAccess: true,
            context: { skipLog: true, skipRevalidate: true },
          })
        } catch (e) {
          req.payload.logger.error(`empty-draft cleanup failed: ${String(e)}`)
        }
      },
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
              hooks: {
                // Safety net for API saves: empty URL -> made from the title, made unique.
                beforeValidate: [
                  async ({ value, data, originalDoc, req }) => {
                    if (value || originalDoc?.slug || !data?.title) return value
                    const base = slugify(data.title) || 'story'
                    for (let n = 1; ; n++) {
                      const candidate = n === 1 ? base : `${base}-${n}`
                      const { totalDocs } = await req.payload.count({ collection: 'articles', where: { slug: { equals: candidate } }, overrideAccess: true })
                      if (!totalDocs) return candidate
                    }
                  },
                ],
              },
            } as TextField,
            { name: 'summary', type: 'textarea', required: true, maxLength: 300, label: 'Summary', admin: { condition: notShort } },
            {
              name: 'heroImage',
              type: 'upload',
              relationTo: 'media',
              // Required when an editor/admin PUBLISHES (Google News / Discover need a large image).
              // Drafts, and a reporter's "send for approval", may go without it – the editor adds the photo.
              validate: (value: unknown, { req, data }: { req: { user?: unknown }; data: { _status?: string } }) => {
                const role = (req.user as { role?: string } | null)?.role
                if (!value && data?._status === 'published' && role !== 'reporter') return 'Main image is required before publishing.'
                return true
              },
              label: 'Image (required to publish)',
              admin: { condition: notShort, description: 'Min 1200px wide, original or licensed, with alt + credit.' },
            },
            {
              name: 'body',
              type: 'richText',
              label: 'Body',
              editor: lexicalEditor({ features: ({ defaultFeatures }) => [...defaultFeatures, BlocksFeature({ blocks: [YouTubeBlock] })] }),
              admin: { condition: (_, s) => s?.type !== 'live', description: 'Put the key facts (who/what/where/when) in the first paragraph.' },
            },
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
                { name: 'image', type: 'upload', relationTo: 'media' },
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
    { name: 'category', type: 'relationship', relationTo: 'categories', required: true, index: true, label: 'Primary Category', admin: { description: 'Decides the URL and breadcrumb.' } },
    {
      name: 'additionalCategories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      index: true,
      label: 'Secondary Category',
      admin: { condition: notShort, description: 'Story also appears on these category pages (URL stays the primary one).' },
      filterOptions: ({ data }) => (data?.category ? { id: { not_equals: typeof data.category === 'object' ? data.category.id : data.category } } : true),
    },
            { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true, label: 'Tags', admin: { condition: notShort, description: 'Pick tags (create new ones under Tags).' } },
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
      admin: { condition: notShort, description: 'Default = your own name (Team → Users → Author profile, or an Author with the same name). Otherwise the news desk.' },
    },
            {
              type: 'collapsible',
              label: 'SEO (optional)',
              admin: { initCollapsed: true, condition: notShort },
              fields: [
                { name: 'metaTitle', type: 'text', label: 'Meta Title', maxLength: 60, admin: { description: 'Up to 60 characters. Empty = the headline is used.' } },
                { name: 'metaDescription', type: 'textarea', label: 'Meta Description', maxLength: 160, admin: { description: 'Up to 160 characters. Empty = the summary is used.' } },
                { name: 'newsKeywords', type: 'text', hasMany: true, label: 'Meta Keywords', admin: { description: 'Up to 10 short phrases.' } },
                { name: 'noindex', type: 'checkbox', defaultValue: false, label: 'Exclude from search engines (hide from Google, e.g. PR copy)' },
              ],
            },
            { name: 'ogImage', admin: { hidden: true }, type: 'upload', relationTo: 'media', label: 'Social share image (optional)' },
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
    { name: 'type', type: 'select', required: true, defaultValue: 'article', admin: { position: 'sidebar', condition: typePicker }, options: [{ label: 'Article', value: 'article' }, { label: 'Live', value: 'live' }] },
    {
      name: 'liveEnded',
      type: 'checkbox',
      defaultValue: false,
      label: 'Live coverage finished (Mark as complete)',
      admin: { position: 'sidebar', condition: (_, s) => s?.type === 'live', description: 'Removes the LIVE badge; Google gets the end time (coverageEndTime).' },
    },
    { name: 'seoChecklist', type: 'ui', admin: { position: 'sidebar', condition: notShort, components: { Field: '@/components/admin/SeoChecklist' } } },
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
    { name: 'hideAuthor', type: 'checkbox', defaultValue: false, label: 'Show as "Sachet News Desk" (hide reporter name)', admin: { hidden: true, position: 'sidebar', description: 'For desk/agency-based copy. Byline + schema then credit the organisation.' } },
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
        { name: 'featured', type: 'checkbox', label: 'Lead', defaultValue: false, admin: { hidden: true } }, // set from Display Order
        { name: 'breaking', type: 'checkbox', label: 'Breaking', defaultValue: false, admin: { hidden: true } }, // set from the Breaking News screen
        { name: 'trending', type: 'checkbox', label: 'Trending', defaultValue: false, admin: { hidden: true } },
      ],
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
