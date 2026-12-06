import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff, publishedOrStaff } from '../access'
import { slugField } from '../fields/slug'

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
    defaultColumns: ['title', 'type', 'category', 'author', '_status', 'publishedAt'],
    listSearchableFields: ['title', 'slug', 'summary'],
  },
  access: {
    read: publishedOrStaff,
    create: isStaff, // reporters can create drafts
    update: isStaff,
    delete: isEditorOrAdmin,
  },
  versions: { drafts: { schedulePublish: true }, maxPerDoc: 25 }, // manual "Save draft" – no autosave, so no blank drafts pile up
  hooks: {
    beforeChange: [
      ({ data, originalDoc, req }) => {
        const role = (req.user as { role?: string } | null)?.role
        // Reporters may only save drafts; publishing is for editors/admin.
        if (role === 'reporter' && data._status === 'published') data._status = 'draft'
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
              label: 'Main image',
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
            { name: 'tags', type: 'text', hasMany: true, label: 'Tags / keywords (internal)', admin: { description: 'Type a keyword and press Enter. Used only as keywords in metadata – there are NO public tag pages (avoids thin pages).' } },
            { name: 'noindex', type: 'checkbox', defaultValue: false, label: 'Do not index this story' },
          ],
        },
      ],
    },

    // ---- sidebar ----
    { name: 'type', type: 'select', required: true, defaultValue: 'article', admin: { position: 'sidebar' }, options: [{ label: 'Article', value: 'article' }, { label: 'Live', value: 'live' }] },
    slugField(),
    { name: 'category', type: 'relationship', relationTo: 'categories', required: true, index: true, admin: { position: 'sidebar' } },
    { name: 'author', type: 'relationship', relationTo: 'authors', required: true, index: true, label: 'Written by', admin: { position: 'sidebar' } },
    { name: 'editedBy', type: 'relationship', relationTo: 'authors', label: 'Edited by (optional)', admin: { position: 'sidebar' } },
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
    { name: 'videoUrl', type: 'text', label: 'YouTube URL', admin: { position: 'sidebar' } },
    { name: 'publishedAt', type: 'date', index: true, admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' }, description: 'Set automatically on first publish. Not changed later.' } },
    { name: 'modifiedAt', type: 'date', admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' }, description: 'Public "updated" time. Only changes when you tick the box below.' } },
    { name: 'markUpdated', type: 'checkbox', defaultValue: false, label: 'Significant update (changes the public updated time)', admin: { position: 'sidebar' } },
  ],
}
