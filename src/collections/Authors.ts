import type { CollectionConfig } from 'payload'
import { editorNav, isAdmin, isEditorOrAdmin } from '../access'
import { refreshAll } from '../lib/revalidate'
import { slugField } from '../fields/slug'

// Real people only (E-E-A-T). No invented names or credentials. A profile page is generated for each author.
export const Authors: CollectionConfig = {
  slug: 'authors',
  labels: { singular: 'लेखक (Author)', plural: 'लेखक (Authors)' },
  admin: { useAsTitle: 'name', group: 'Team', hidden: editorNav },
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isAdmin },
  hooks: { afterChange: [() => refreshAll()], afterDelete: [() => refreshAll()] },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField(),
    { name: 'role', type: 'text', label: 'Role / beat', admin: { description: 'e.g. राजनीतिक संवाददाता, स्पोर्ट्स डेस्क' } },
    { name: 'photo', type: 'upload', relationTo: 'media' },
    { name: 'bio', type: 'textarea', required: true, admin: { description: 'Real bio and experience only.' } },
    {
      name: 'social',
      type: 'array',
      labels: { singular: 'Profile link', plural: 'Profile links' },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'url', type: 'text', required: true },
      ],
    },
    { name: 'isDesk', type: 'checkbox', label: 'This is a desk / team byline (e.g. न्यूज़ डेस्क)', defaultValue: false },
  ],
}
