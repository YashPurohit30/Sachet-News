import type { CollectionConfig, TextareaField } from 'payload'
import { editorNav, isEditorOrAdmin, isStaff } from '../access'

const MAX_WORDS = 100
const words = (s?: string | null) => (s ?? '').trim().split(/\s+/).filter(Boolean).length
const maxWords: NonNullable<TextareaField['validate']> = (value) => (words(value) > MAX_WORDS ? `Maximum ${MAX_WORDS} words (now ${words(value)}).` : true)

// Managed list of tags. Tags show as chips under each story and link to /search?q=<tag> (noindex, blocked in robots.txt).
// There are NO public tag pages, so they cannot create thin pages for Google (docs/14, CLAUDE.md §14).
export const Tags: CollectionConfig = {
  slug: 'tags',
  labels: { singular: 'Tag', plural: 'Tags' },
  admin: {
    useAsTitle: 'name',
    group: 'Content Creation',
    defaultColumns: ['name', 'description', 'createdAt', 'updatedAt'],
    hidden: editorNav,
    hideAPIURL: true, // no API tab / API URL
    description: 'Create tags here, then pick them on each story (Tags field). Readers see them under the story; a tap shows all stories with that tag (search).',
  },
  access: { read: isStaff, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin, readVersions: isEditorOrAdmin },
  versions: { maxPerDoc: 50 }, // History tab: every change to a tag with its date and who/what changed
  fields: [
    { name: 'name', type: 'text', required: true, unique: true, index: true, label: 'Tag name (e.g. Gold Price Today)' },
    { name: 'description', type: 'textarea', label: 'Description (optional, max 100 words)', validate: maxWords, admin: { description: 'A short note on what this tag is for. Max 100 words.' } },
    { name: 'tagCrumb', type: 'ui', admin: { components: { Field: '@/components/admin/TagCrumb' } } },
  ],
}
