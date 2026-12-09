import type { CollectionConfig } from 'payload'
import { adminOnlyNav, isAdmin, isStaff } from '../access'
import { refreshAll } from '../lib/revalidate'

/**
 * Direct-sold / house banners (Publive "Banners"). Each banner fills one of the fixed ad slots
 * (sizes are reserved in CSS, so no layout shift). No active banner → the slot shows the placeholder
 * (later: AdSense / Ad Manager code).
 */
export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'बैनर (Banner)', plural: 'बैनर (Banners)' },
  admin: {
    useAsTitle: 'name',
    group: 'Content Creation',
    hidden: adminOnlyNav, // client: Banners are admin-only
    defaultColumns: ['name', 'slot', 'pages', 'active', 'expiresAt'],
    description: 'Local / direct ads. Upload the exact size shown for each slot.',
  },
  access: { read: isStaff, create: isAdmin, update: isAdmin, delete: isAdmin },
  hooks: { afterChange: [() => refreshAll()], afterDelete: [() => refreshAll()] },
  fields: [
    { name: 'name', type: 'text', required: true, label: 'Name (internal, e.g. "Sharma Jewellers – Diwali")' },
    {
      type: 'row',
      fields: [
        {
          name: 'slot',
          type: 'select',
          required: true,
          defaultValue: 'top',
          label: 'Slot',
          options: [
            { label: 'Top banner – mobile 320×100, desktop 728×90', value: 'top' },
            { label: 'Home middle – mobile 300×250, desktop 728×90', value: 'mid' },
            { label: 'Inside article – 300×250', value: 'in' },
          ],
        },
        {
          name: 'pages',
          type: 'select',
          hasMany: true,
          label: 'Show on (empty = everywhere this slot exists)',
          options: [
            { label: 'Home page', value: 'home' },
            { label: 'Category pages', value: 'category' },
            { label: 'Article pages', value: 'article' },
            { label: 'Other lists (latest, live, search)', value: 'list' },
          ],
        },
      ],
    },
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      label: 'Only for these categories (optional)',
      admin: { description: 'E.g. a Bihar shop → only on Bihar category pages and Bihar stories. Empty = all.' },
    },
    { name: 'mobileImage', type: 'upload', relationTo: 'media', required: true, label: 'Mobile image (320×100 or 300×250)' },
    { name: 'desktopImage', type: 'upload', relationTo: 'media', label: 'Desktop image (728×90) – optional, mobile image is used if empty' },
    {
      name: 'url',
      type: 'text',
      label: 'Click URL',
      validate: (v: string | null | undefined) => !v || /^https?:\/\/[^\s]+$/.test(v) || 'Must start with http:// or https://',
    },
    {
      type: 'row',
      fields: [
        { name: 'startsAt', type: 'date', label: 'Start', admin: { date: { pickerAppearance: 'dayAndTime' } } },
        { name: 'expiresAt', type: 'date', label: 'Expiry', admin: { date: { pickerAppearance: 'dayAndTime' }, description: 'Banner disappears automatically after this.' } },
      ],
    },
    { name: 'priority', type: 'number', defaultValue: 0, label: 'Priority (higher wins when two banners match)' },
    { name: 'active', type: 'checkbox', defaultValue: true, label: 'Active', admin: { position: 'sidebar' } },
  ],
}
