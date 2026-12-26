import type { CollectionConfig } from 'payload'
import { editorNav, isEditorOrAdmin, isStaff, publishedOrStaff } from '../access'
import { refreshAll } from '../lib/revalidate'
import { slugField } from '../fields/slug'

// Vertical full-screen stories (Google Discover). Home section is switched on in Site settings.
export const WebStories: CollectionConfig = {
  slug: 'web-stories',
  labels: { singular: 'Web Story', plural: 'Web Stories' },
  admin: { useAsTitle: 'title', group: false, hidden: editorNav },
  access: { read: publishedOrStaff, create: isStaff, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: { afterChange: [() => refreshAll()], afterDelete: [() => refreshAll()] },
  versions: { drafts: true, maxPerDoc: 10 },
  fields: [
    { name: 'title', type: 'text', required: true, label: 'Title' },
    slugField(),
    { name: 'cover', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'image' } }, required: true, label: 'Cover image (vertical 9:16 works best)' },
    {
      name: 'slides',
      type: 'array',
      minRows: 3,
      maxRows: 20,
      label: 'Slides (3–20)',
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'image' } }, required: true },
        { name: 'text', type: 'textarea', maxLength: 200, label: 'Short text on the slide' },
      ],
    },
    { name: 'publishedAt', type: 'date', admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } } },
  ],
}
