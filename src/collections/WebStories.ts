import type { CollectionConfig } from 'payload'
import { editorNav, isAdmin, isEditorOrAdmin, isStaff, publishedOrStaff } from '../access'
import { refreshAll } from '../lib/revalidate'
import { slugField } from '../fields/slug'

// Vertical full-screen stories (Google Discover). Home section is switched on in Site settings.
export const WebStories: CollectionConfig = {
  slug: 'web-stories',
  labels: { singular: 'वेब स्टोरी (Web Story)', plural: 'वेब स्टोरीज़ (Web Stories)' },
  admin: { useAsTitle: 'title', group: 'Content Creation', hidden: editorNav },
  access: { read: publishedOrStaff, create: isStaff, update: isEditorOrAdmin, delete: isAdmin },
  hooks: { afterChange: [() => refreshAll()], afterDelete: [() => refreshAll()] },
  versions: { drafts: true, maxPerDoc: 10 },
  fields: [
    { name: 'title', type: 'text', required: true, label: 'शीर्षक' },
    slugField(),
    { name: 'cover', type: 'upload', relationTo: 'media', required: true, label: 'Cover image (vertical 9:16 works best)' },
    {
      name: 'slides',
      type: 'array',
      minRows: 3,
      maxRows: 20,
      label: 'Slides (3–20)',
      fields: [
        { name: 'image', type: 'upload', relationTo: 'media', required: true },
        { name: 'text', type: 'textarea', maxLength: 200, label: 'Short text on the slide' },
      ],
    },
    { name: 'publishedAt', type: 'date', admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } } },
  ],
}
