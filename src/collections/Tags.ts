import type { CollectionConfig, FieldHook, TextareaField } from 'payload'
import { editorNav, isEditorOrAdmin, isStaff } from '../access'
import { slugify } from '../lib/slugify'
import { refreshAll } from '../lib/revalidate'

const MAX_WORDS = 100
const words = (s?: string | null) => (s ?? '').trim().split(/\s+/).filter(Boolean).length
const maxWords: NonNullable<TextareaField['validate']> = (value) => (words(value) > MAX_WORDS ? `Maximum ${MAX_WORDS} words (now ${words(value)}).` : true)

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Topic URL: made from the name (Hindi is transliterated) when left empty; a clash with another tag gets -2, -3 … */
export const tagSlug: FieldHook = async ({ value, data, originalDoc, req }) => {
  const typed = typeof value === 'string' ? value.trim().toLowerCase().replace(/-+$/, '') : ''
  if (typed) return typed
  if (originalDoc?.slug) return originalDoc.slug
  const base = slugify(String(data?.name ?? '')) || 'topic'
  for (let n = 1; n < 50; n++) {
    const candidate = n === 1 ? base : `${base}-${n}`
    const { totalDocs } = await req.payload.count({ collection: 'tags', req, overrideAccess: true, where: { slug: { equals: candidate }, ...(originalDoc?.id ? { id: { not_equals: originalDoc.id } } : {}) } })
    if (!totalDocs) return candidate
  }
  return `${base}-${Date.now()}`
}

// Managed list of tags. Tags show as chips under each story and each has a topic page /topic/<slug>
// listing its stories. A topic page with fewer than TOPIC_MIN_STORIES stories is noindex and left out of the
// sitemap, and one with none is a 404, so tags cannot create thin pages for Google (docs/14).
export const Tags: CollectionConfig = {
  slug: 'tags',
  labels: { singular: 'Tag', plural: 'Tags' },
  admin: {
    useAsTitle: 'name',
    group: 'Content Creation',
    defaultColumns: ['name', 'description', 'createdAt', 'updatedAt'],
    hidden: editorNav,
    hideAPIURL: true, // no API tab / API URL
    components: { edit: { SaveButton: '@/components/admin/SaveAndGoHome' } }, // after Save → admin Home (Raghav 2026-12-26)
    description: 'Create tags here, then pick them on each story (Tags field). Readers see them under the story; a tap opens the topic page with every story that has the tag. Add a short description: it shows at the top of the topic page.',
  },
  hooks: {
    afterChange: [
      // URL changed → 301 from the old topic URL, so links and Google keep working.
      async ({ doc, previousDoc, req, operation }) => {
        if (operation === 'update' && previousDoc?.slug && doc.slug && previousDoc.slug !== doc.slug) {
          const from = `/topic/${previousDoc.slug}`
          try {
            const exists = await req.payload.find({ collection: 'redirects', where: { from: { equals: from } }, limit: 1, depth: 0, req })
            if (!exists.totalDocs) await req.payload.create({ collection: 'redirects', req, data: { from, type: '301', to: { type: 'custom', url: `/topic/${doc.slug}` } } as never })
          } catch (e) {
            req.payload.logger.error(`topic redirect failed for tag ${doc.id}: ${String(e)}`)
          }
        }
        await refreshAll()
      },
    ],
    afterDelete: [() => refreshAll()],
  },
  access: { read: isStaff, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin, readVersions: isEditorOrAdmin },
  versions: { maxPerDoc: 50 }, // History tab: every change to a tag with its date and who/what changed
  fields: [
    { name: 'name', type: 'text', required: true, unique: true, index: true, label: 'Tag name (e.g. Gold Price Today)', hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : value)] } }, // "Us tarrif " → "Us tarrif"
    {
      name: 'slug',
      type: 'text',
      label: 'URL',
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Topic page address: /topic/<URL>. Left empty, it is made from the name. Changing it later adds a 301 from the old address.' },
      hooks: { beforeValidate: [tagSlug] },
      validate: (v: unknown) => (v == null || v === '' || (typeof v === 'string' && SLUG_RE.test(v)) ? true : 'Use lowercase English letters, numbers and single hyphens (e.g. gold-price-today)'),
    },
    { name: 'description', type: 'textarea', label: 'Description (optional, max 100 words)', validate: maxWords, admin: { description: 'Shown at the top of the topic page and used as its Google description. Max 100 words.' } },
    { name: 'tagCrumb', type: 'ui', admin: { components: { Field: '@/components/admin/TagCrumb' } } },
  ],
}
