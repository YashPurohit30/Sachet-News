import type { GlobalConfig } from 'payload'
import { editorNav, isAdminField, isEditorOrAdmin } from '../access'
import { refreshAll } from '../lib/revalidate'

// Replaces the demo's SHOW flags: the editor can switch home sections on/off without a developer.
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  admin: { group: false, hidden: editorNav },
  access: { read: () => true, update: isEditorOrAdmin },
  hooks: { afterChange: [() => refreshAll()] },
  fields: [
    { name: 'siteName', type: 'text', defaultValue: 'Sachet Today', required: true },
    { name: 'tagline', type: 'text', defaultValue: 'आपकी जागरूकता, देश की ताकत' },
    { name: 'breakingImage', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'image' } }, label: 'Default image for Breaking stories', admin: { description: 'Every Breaking story gets this image automatically.' } },
    {
      name: 'announcement',
      type: 'group',
      label: 'Announcement bar (thin strip under the header, all pages)',
      fields: [
        { name: 'enabled', type: 'checkbox', defaultValue: false, label: 'Show announcement' },
        { name: 'text', type: 'text', maxLength: 90, label: 'Text (max 90 chars)', admin: { condition: (_, s) => Boolean(s?.enabled) } },
        { name: 'url', type: 'text', label: 'Link (optional, e.g. /live or https://…)', admin: { condition: (_, s) => Boolean(s?.enabled) } },
        { name: 'expiresAt', type: 'date', label: 'Hide automatically after', admin: { condition: (_, s) => Boolean(s?.enabled), date: { pickerAppearance: 'dayAndTime' } } },
      ],
    },
    {
      name: 'homeSections',
      type: 'group',
      label: 'Home page sections',
      fields: [
        { name: 'showTicker', type: 'checkbox', defaultValue: true, label: 'Breaking ticker' },
        { name: 'showRates', type: 'checkbox', defaultValue: false, label: 'Today\'s rates (gold / petrol / Sensex)' },
        { name: 'showHoroscope', type: 'checkbox', defaultValue: false, label: 'Daily horoscope' },
        { name: 'showWebStories', type: 'checkbox', defaultValue: false, label: 'Web stories' },
        { name: 'showTrending', type: 'checkbox', defaultValue: false, label: 'Trending' },
      ],
    },
    {
      name: 'rates',
      type: 'array',
      label: 'Rates widget values',
      admin: { condition: (d) => Boolean(d?.homeSections?.showRates) },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'value', type: 'text', required: true },
        { name: 'change', type: 'text' },
      ],
    },
    {
      name: 'social',
      type: 'group',
      fields: [
        { name: 'facebook', type: 'text' },
        { name: 'youtube', type: 'text' },
        { name: 'x', type: 'text' },
        { name: 'instagram', type: 'text' },
        { name: 'whatsapp', type: 'text' },
      ],
    },
    {
      name: 'facebookAppId',
      type: 'text',
      label: 'Facebook App ID (optional)',
      admin: { description: 'Only if you have a Facebook app for this site (developers.facebook.com). Adds the fb:app_id tag to every page; leave empty otherwise.' },
      validate: (v: unknown) => (v == null || v === '' || /^\d{5,20}$/.test(String(v)) ? true : 'Numbers only, e.g. 123456789012345'),
    },
    {
      name: 'adsTxt',
      type: 'textarea',
      label: 'ads.txt (served at /ads.txt)',
      access: { update: isAdminField },
      admin: { description: 'Paste the line(s) Google AdSense / Ad Manager gives you, e.g. google.com, pub-XXXX, DIRECT, f08c47fec0942fa0' },
    },
    {
      name: 'organization',
      type: 'group',
      label: 'Publisher identity (used for schema + About)',
      access: { update: isAdminField },
      fields: [
        { name: 'legalName', type: 'text' },
        { name: 'email', type: 'email' },
        { name: 'phone', type: 'text' },
        { name: 'address', type: 'textarea' },
        { name: 'logo', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { contains: 'image' } } },
      ],
    },
  ],
}
