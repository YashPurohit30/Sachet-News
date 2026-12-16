import type { CollectionConfig } from 'payload'
import { isAdmin, isEditorOrAdmin } from '../access'
import { refreshAll } from '../lib/revalidate'
import { slugField } from '../fields/slug'

// Only create categories the newsroom can keep fresh (no empty / thin category pages).
export const Categories: CollectionConfig = {
  slug: 'categories',
  labels: { singular: 'Category', plural: 'Categories' },
  admin: { useAsTitle: 'name', group: 'Content Creation', defaultColumns: ['name', 'slug', 'order'] },
  access: { read: () => true, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isAdmin },
  hooks: { afterChange: [() => refreshAll()], afterDelete: [() => refreshAll()] },
  fields: [
    { name: 'name', type: 'text', required: true, label: 'Name', admin: { description: 'Shown on the website. Write it in Hindi.' } },
    slugField(),
    { name: 'order', type: 'number', defaultValue: 100, admin: { position: 'sidebar', description: 'Menu order (small = first)' } },
    {
      name: 'group',
      type: 'select',
      defaultValue: 'other',
      admin: { position: 'sidebar' },
      options: [
        { label: 'State', value: 'state' },
        { label: 'National & World', value: 'national' },
        { label: 'Other', value: 'other' },
      ],
    },
    {
      name: 'intro',
      type: 'textarea',
      label: 'Intro text (shown on category page)',
      admin: { description: 'Unique 1–2 line introduction – avoids thin category pages.' },
    },
    { name: 'metaTitle', type: 'text', maxLength: 60 },
    { name: 'metaDescription', type: 'textarea', maxLength: 160 },
    { name: 'showInMenu', type: 'checkbox', defaultValue: true, label: 'Show in menu', admin: { position: 'sidebar', description: 'Untick to remove this category from the header and the menu. Its page and stories stay online.' } },
    { name: 'showOnHome', type: 'checkbox', defaultValue: true, admin: { position: 'sidebar', description: 'Show a block for this category on the home page' } },
  ],
}
