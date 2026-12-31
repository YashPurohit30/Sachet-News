import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access'
import { refreshAll } from '../lib/revalidate'

/**
 * Direct-sold / house banners (Publive "Banners"). A fixed-size banner fills one of the fixed ad slots (its size is
 * reserved, so no layout shift). "Any size" banners (any_*) are shown full width at their own shape and stack in their
 * spot; `device` says on which screens. No active banner → nothing is shown.
 */
/** History (Raghav 2026-12-31): who added a banner, and who removed it and when. "Remove" keeps the banner (hidden from the
 *  website and the edit tabs) so Banners → History can show every ad that ever ran. */
const stamp: CollectionBeforeChangeHook = ({ data, operation, originalDoc, req }) => {
  const uid = req.user?.collection === 'users' ? req.user.id : undefined
  if (operation === 'create' && uid && !data.createdBy) data.createdBy = uid
  if (data.removedAt && !originalDoc?.removedAt) {
    data.active = false
    if (uid) data.removedBy = uid
  }
  return data
}

export const Banners: CollectionConfig = {
  slug: 'banners',
  labels: { singular: 'Banner', plural: 'Banners' },
  admin: {
    useAsTitle: 'name',
    group: 'Content Creation',
    hidden: true, // managed on the Banners screen (/admin/banners: Desktop / Mobile tabs)
    defaultColumns: ['name', 'placement', 'pages', 'active', 'expiresAt'],
    description: 'Ads (Publive style). Pick the placement (device + column + size), upload an image of EXACTLY that size, set pages and expiry.',
  },
  access: { read: isStaff, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  hooks: { beforeChange: [stamp], afterChange: [() => refreshAll()], afterDelete: [() => refreshAll()] },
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
        // "Any size" ads (Raghav 2026-12-30): any picture, shown full width at its own shape, several stacked in one spot.
        { label: 'Any size · Inside the story (after the 2nd paragraph)', value: 'any_story_middle' },
        { label: 'Any size · End of the story', value: 'any_story_end' },
        { label: 'Any size · Top of category and list pages', value: 'any_page_top' },
      ],
      admin: { description: 'Fixed sizes: the image must be exactly the size in the placement, and a Desktop banner does not show on mobile (one banner per device). "Any size": any picture, shown full width; pick the device below.' },
    },
    {
      name: 'device',
      type: 'select',
      defaultValue: 'both',
      label: 'Device ("Any size" ads only)',
      options: [
        { label: 'Desktop + Mobile', value: 'both' },
        { label: 'Desktop only', value: 'desktop' },
        { label: 'Mobile only', value: 'mobile' },
      ],
      admin: { description: 'One picture for both screens: it fits the screen width by itself and phones get a smaller, lighter copy. Fixed-size placements ignore this (their device is in the placement).' },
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
    { name: 'image', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'image' } }, required: true, label: 'Banner image (fixed sizes: exactly that size; "Any size": any picture)' },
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
        {
          name: 'expiresAt',
          type: 'date',
          label: 'Expiry',
          admin: { date: { pickerAppearance: 'dayAndTime' }, description: 'Banner disappears automatically after this.' },
          // a date already gone hides the banner at once (2026-12-31: "23-01-2017" typed for 2027); an old date saved earlier may stay
          validate: (v: Date | string | null | undefined, { previousValue }: { previousValue?: Date | string | null }) => {
            if (!v || +new Date(v) >= Date.now()) return true
            if (previousValue && +new Date(previousValue) === +new Date(v)) return true
            return `The expiry date ${new Date(v).toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })} has already passed. Pick a future date.`
          },
        },
      ],
    },
    { name: 'priority', type: 'number', defaultValue: 0, label: 'Priority (higher wins when two banners match)' },
    { name: 'active', type: 'checkbox', defaultValue: true, label: 'Active', admin: { position: 'sidebar' } },
    { name: 'createdBy', type: 'relationship', relationTo: 'users', label: 'Added by', admin: { readOnly: true, position: 'sidebar' } },
    { name: 'removedAt', type: 'date', label: 'Removed on', admin: { readOnly: true, position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'removedBy', type: 'relationship', relationTo: 'users', label: 'Removed by', admin: { readOnly: true, position: 'sidebar' } },
  ],
}
