import type { Access, CollectionConfig, Where } from 'payload'
import { isEditorOrAdmin, isStaff, publishedOrStaff } from '../access'
import { slugField } from '../fields/slug'
import { refreshArticlePaths } from '../lib/revalidate'
import { logActivity } from '../lib/activity'

/**
 * One collection, two post types:
 *  - article: normal story
 *  - live:    live blog (timeline of short updates) -> LiveBlogPosting schema
 * Public URL: /{category.slug}/{slug}   (clean, lowercase, English, stable)
 */
export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'ख़बर (Article)', plural: 'ख़बरें (Articles)' },
  admin: {
    useAsTitle: 'title',
    group: 'Content Creation',
    defaultColumns: ['title', 'type', 'category', 'author', '_status', 'needsApproval', 'publishedAt'],
    listSearchableFields: ['title', 'slug', 'summary'],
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
      return u.role === 'reporter' ? ({ createdBy: { equals: u.id } } as Where) : true
    }) as Access,
    delete: isEditorOrAdmin,
  },
  versions: { drafts: { schedulePublish: true }, maxPerDoc: 25 }, // manual "Save draft" – no autosave, so no blank drafts pile up
  hooks: {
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
      // Activity log: who did what.
      async ({ doc, previousDoc, req, operation }) => {
        if (req.context?.skipRevalidate || req.context?.skipLog) return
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
        if (req.context?.skipRevalidate) return // bulk reorder refreshes once at the end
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
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Story',
          fields: [
            { name: 'title', type: 'text', required: true, label: 'शीर्षक (Hindi headline)', admin: { description: 'Precise, not sensational. Keep key search words (e.g. IND vs ENG, Sensex) in Latin script.' } },
            { name: 'summary', type: 'textarea', required: true, maxLength: 300, label: 'सार (dek / summary)' },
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
              label: 'Main image (required to publish)',
              admin: { description: 'Min 1200px wide, original or licensed, with alt + credit.' },
            },
            {
              name: 'body',
              type: 'richText',
              label: 'Body',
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
              admin: { description: 'Link primary documents, official statements, data (builds trust).' },
              fields: [
                { name: 'label', type: 'text', required: true },
                { name: 'url', type: 'text' },
              ],
            },
            {
              name: 'corrections',
              type: 'array',
              label: 'Corrections / clarifications',
              admin: { description: 'Shown at the end of the story (see Correction Policy).' },
              fields: [
                { name: 'note', type: 'textarea', required: true },
                { name: 'date', type: 'date', required: true, defaultValue: () => new Date().toISOString() },
              ],
            },
            {
              name: 'factCheck',
              type: 'group',
              label: 'Fact-check (only for genuine fact-check stories)',
              admin: { description: 'Fill ALL of claim + rating only if this story fact-checks a specific claim. Leave empty otherwise.' },
              fields: [
                { name: 'claim', type: 'textarea', label: 'Claim checked' },
                { name: 'claimant', type: 'text', label: 'Who made the claim' },
                { name: 'rating', type: 'select', label: 'Verdict', options: [{ label: 'सही (True)', value: 'true' }, { label: 'ग़लत (False)', value: 'false' }, { label: 'भ्रामक (Misleading)', value: 'misleading' }, { label: 'आंशिक रूप से सही (Partly true)', value: 'partly' }, { label: 'सबूत नहीं (Unproven)', value: 'unproven' }] },
              ],
            },
          ],
        },
        {
          label: 'SEO',
          fields: [
            { name: 'metaTitle', type: 'text', maxLength: 60, admin: { description: '≤ 60 chars. Empty = headline.' } },
            { name: 'metaDescription', type: 'textarea', maxLength: 160, admin: { description: '≤ 160 chars. Empty = summary.' } },
            { name: 'ogImage', type: 'upload', relationTo: 'media', label: 'Social share image (optional)' },
            { name: 'titleEn', type: 'text', label: 'English title (optional)', admin: { description: 'For English search. Used as alternative headline in structured data; not shown as the main title.' } },
            { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true, label: 'Tags (internal keywords)', admin: { description: 'Pick tags (create new ones in Content Creation → Tags). Used only as keywords in metadata – there are NO public tag pages (avoids thin pages).' } },
            { name: 'focusKeyphrase', type: 'text', label: 'Focus keyphrase', admin: { description: 'The main search phrase this story should rank for (e.g. "Gold Price Today"). Internal guide – use it in the headline, summary and first paragraph.' } },
            { name: 'newsKeywords', type: 'text', hasMany: true, label: 'News keywords', admin: { description: 'Up to 10 short phrases → <meta name="news_keywords">.' } },
            {
              type: 'collapsible',
              label: 'Social share text (optional)',
              admin: { initCollapsed: true, description: 'Empty = meta title / description are used.' },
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
              admin: { description: 'Leave EMPTY. Only for a story first published elsewhere (syndicated copy) – paste that original full https:// URL.' },
              validate: (v: string | null | undefined) => !v || /^https:\/\/[^\s]+$/.test(v) || 'Must be a full https:// URL',
            },
            { name: 'noindex', type: 'checkbox', defaultValue: false, label: 'Do not index this story' },
          ],
        },
      ],
    },

    // ---- sidebar ----
    { name: 'type', type: 'select', required: true, defaultValue: 'article', admin: { position: 'sidebar' }, options: [{ label: 'Article', value: 'article' }, { label: 'Live', value: 'live' }] },
    {
      name: 'liveEnded',
      type: 'checkbox',
      defaultValue: false,
      label: 'Live coverage finished (Mark as complete)',
      admin: { position: 'sidebar', condition: (_, s) => s?.type === 'live', description: 'Removes the LIVE badge; Google gets the end time (coverageEndTime).' },
    },
    slugField(),
    { name: 'seoChecklist', type: 'ui', admin: { position: 'sidebar', components: { Field: '@/components/admin/SeoChecklist' } } },
    { name: 'createdBy', type: 'relationship', relationTo: 'users', index: true, admin: { hidden: true } },
    {
      name: 'reviewStatus',
      type: 'select',
      defaultValue: 'none',
      label: 'Review status',
      options: [{ label: '—', value: 'none' }, { label: 'Revision required', value: 'revision' }, { label: 'Rejected', value: 'rejected' }],
      admin: { position: 'sidebar', readOnly: true, description: 'Set by the editor/admin with the Review box below.' },
    },
    { name: 'reviewNote', type: 'textarea', label: 'Editor note to writer', admin: { position: 'sidebar', readOnly: true, condition: (_, s) => !!s?.reviewNote } },
    { name: 'reviewControls', type: 'ui', admin: { position: 'sidebar', components: { Field: '@/components/admin/ReviewBox' } } },
    {
      name: 'needsApproval',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      label: 'Pending approval',
      admin: { position: 'sidebar', description: 'Set automatically when a reporter clicks Publish. Cleared when an editor publishes.' },
    },
    { name: 'category', type: 'relationship', relationTo: 'categories', required: true, index: true, label: 'Primary category', admin: { position: 'sidebar', description: 'Decides the URL and breadcrumb.' } },
    {
      name: 'additionalCategories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      index: true,
      label: 'Additional categories',
      admin: { position: 'sidebar', description: 'Story also appears on these category pages (URL stays the primary one).' },
      filterOptions: ({ data }) => (data?.category ? { id: { not_equals: typeof data.category === 'object' ? data.category.id : data.category } } : true),
    },
    {
      name: 'author',
      type: 'relationship',
      relationTo: 'authors',
      required: true,
      index: true,
      label: 'Written by',
      // Preselected = the desk byline ("न्यूज़ डेस्क") so editors only change it when a named reporter wrote the story.
      defaultValue: async ({ req }: { req: { user?: { authorProfile?: unknown } | null; payload: { find: (a: unknown) => Promise<{ docs: { id: number | string }[] }> } } }) => {
        const mine = req.user?.authorProfile
        if (mine) return typeof mine === 'object' ? (mine as { id: number | string }).id : (mine as number | string)
        const { docs } = await req.payload.find({ collection: 'authors', where: { isDesk: { equals: true } }, limit: 1, depth: 0, sort: 'createdAt' })
        return docs[0]?.id
      },
      admin: { position: 'sidebar', description: 'Default = your own byline (set in Team → Users), else the desk byline. Change if needed.' },
    },
    { name: 'editedBy', type: 'relationship', relationTo: 'authors', label: 'Edited by (optional)', admin: { position: 'sidebar' } },
    { name: 'hideAuthor', type: 'checkbox', defaultValue: false, label: 'Show as "Sachet News Desk" (hide reporter name)', admin: { position: 'sidebar', description: 'For desk/agency-based copy. Byline + schema then credit the organisation.' } },
    {
      name: 'contentLabel',
      type: 'select',
      defaultValue: 'staff',
      required: true,
      admin: { position: 'sidebar', description: 'Readers must be able to tell these apart.' },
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
        { name: 'featured', type: 'checkbox', label: 'Lead', defaultValue: false },
        { name: 'breaking', type: 'checkbox', label: 'Breaking', defaultValue: false },
        { name: 'trending', type: 'checkbox', label: 'Trending', defaultValue: false },
      ],
    },
    {
      name: 'featuredRank',
      type: 'number',
      min: 1,
      max: 20,
      label: 'Lead position (1 = first slide)',
      admin: { position: 'sidebar', condition: (_, s) => !!s?.featured, description: 'Order of Lead stories in the home slider.' },
    },
    { name: 'videoUrl', type: 'text', label: 'YouTube URL', admin: { position: 'sidebar' } },
    { name: 'publishedAt', type: 'date', index: true, admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' }, description: 'Set automatically on first publish. Not changed later.' } },
    { name: 'modifiedAt', type: 'date', admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' }, description: 'Public "updated" time. Only changes when you tick the box below.' } },
    { name: 'markUpdated', type: 'checkbox', defaultValue: false, label: 'Significant update (changes the public updated time)', admin: { position: 'sidebar' } },
  ],
}
