import type { CollectionConfig } from 'payload'
import { editorNav, isAdmin, isEditorOrAdmin, isStaff } from '../access'

// Managed list of tags. Tags are internal keywords (article metadata) – there are NO public tag pages,
// so they cannot create thin pages for Google (docs/14, CLAUDE.md §14).
export const Tags: CollectionConfig = {
  slug: 'tags',
  labels: { singular: 'टैग (Tag)', plural: 'टैग (Tags)' },
  admin: { useAsTitle: 'name', group: 'Content Creation', defaultColumns: ['name', 'createdAt'], hidden: editorNav, description: 'Create tags here, then pick them on each story (SEO tab). Tags are keywords only – they have no public page.' },
  access: { read: isStaff, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isAdmin },
  fields: [{ name: 'name', type: 'text', required: true, unique: true, index: true, label: 'Tag name (e.g. Gold Price Today)' }],
}
