import type { CollectionConfig } from 'payload'
import { editorNav, isAdmin, isEditorOrAdmin, publishedOrStaff } from '../access'
import { refreshAll } from '../lib/revalidate'
import { slugField } from '../fields/slug'

// About, Contact, Editorial Policy, Privacy, Terms, Disclaimer, Grievance, Correction Policy.
export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'पेज (Page)', plural: 'पेज (Pages)' },
  admin: { useAsTitle: 'title', group: 'Content Creation', hidden: editorNav },
  access: { read: publishedOrStaff, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isAdmin },
  hooks: { afterChange: [() => refreshAll()], afterDelete: [() => refreshAll()] },
  versions: { drafts: true, maxPerDoc: 15 },
  fields: [
    { name: 'title', type: 'text', required: true },
    slugField('e.g. about-us, privacy-policy, grievance-redressal'),
    { name: 'content', type: 'richText', required: true },
    { name: 'metaDescription', type: 'textarea', maxLength: 160 },
  ],
}
