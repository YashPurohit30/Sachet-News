import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access'
import { refreshAll } from '../lib/revalidate'

/**
 * Direct-sold / house banners (Publive "Banners"). Each banner fills one of the fixed ad slots
 * (sizes are reserved in CSS, so no layout shift). No active banner → the slot shows the placeholder
 * (later: AdSense / Ad Manager code).
 */
export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'Banner', plural: 'Banners' },
  admin: {
    useAsTitle: 'name',
    group: 'Content Creation',
    hidden: true, // managed on the Banners screen (/admin/banners: Desktop / Mobile / Announcement tabs)
    defaultColumns: ['name', 'placement', 'pages', 'active', 'expiresAt'],
    description: 'Ads (Publive style). Pick the placement (device + column + size), upload an image of EXACTLY that size, set pages and expiry. Announcement bar text: Settings → Site Settings → Announcement.',
  },
  access: { read: isStaff, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: { afterChange: [() => refreshAll()], afterDelete: [() => refreshAll()] },
  fields: [
    { name: 'name', type: 'text', required: true, label: 'Name (internal, e.g. "Sharma Jewellers – Diwali")' },
    {
      name: 'placement',
      type: 'select',
      required: true,
      defaultValue: 'desktop_left_728x90',
      label: 'Placement (device · column · size)',
      options: [
        { label: 'Desktop · Left column · 728×90 (top of page)', value: 'desktop_left_728x90' },
        { label: 'Desktop · Left column · 728×180 (middle of page / inside story)', value: 'desktop_left_728x180' },
        { label: 'Desktop · Right column · 300×50 (story & list pages)', value: 'desktop_right_300x50' },
        { label: 'Desktop · Right column · 300×250 (story & list pages)', value: 'desktop_right_300x250' },
        { label: 'Desktop · Right column · 300×600 (story & list pages)', value: 'desktop_right_300x600' },
        { label: 'Mobile · Center · 300×50 (top of page)', value: 'mobile_center_300x50' },
        { label: 'Mobile · Center · 300×250 (middle of page / inside story)', value: 'mobile_center_300x250' },
        { label: 'Mobile · Center · 300×600 (inside story)', value: 'mobile_center_300x600' },
      ],
      admin: { description: 'The image must be exactly the size in the placement. A banner for Desktop does not show on mobile and the other way round – add one banner per device.' },
    },
    {
      name: 'pages',
      type: 'select',
      hasMany: true,
      label: 'Show on (empty = every page that has this placement)',
      options: [
        { label: 'Home page', value: 'home' },
        { label: 'Category pages', value: 'category' },
        { label: 'Article pages', value: 'article' },
        { label: 'Author pages', value: 'author' },
        { label: 'Other lists (latest, live, search)', value: 'list' },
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
    { name: 'image', type: 'upload', relationTo: 'media', required: true, label: 'Banner image (exact size of the placement)' },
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
