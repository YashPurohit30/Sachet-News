import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin } from '../access'
import { refreshAll } from '../lib/revalidate'

/**
 * News Flash: a headline-only line for the red Breaking bar (no story, photo or URL). Written, edited and removed on
 * the Breaking News screen (/admin/breaking-news), editors/admins only. Shows in the red bar only on the day it was
 * published (India time); see src/lib/flash.ts.
 */
export const NewsFlashes: CollectionConfig = {
  slug: 'news-flashes',
  labels: { singular: 'News Flash', plural: 'News Flashes' },
  admin: { useAsTitle: 'headline', hidden: true, defaultColumns: ['headline', 'createdAt'] },
  access: { read: isEditorOrAdmin, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: {
    beforeValidate: [({ data }) => (data && typeof data.headline === 'string' ? { ...data, headline: data.headline.replace(/\s+/g, ' ').trim() } : data)],
    afterChange: [() => refreshAll()],
    afterDelete: [() => refreshAll()],
  },
  fields: [{ name: 'headline', type: 'text', required: true, maxLength: 200, label: 'Headline' }],
}
