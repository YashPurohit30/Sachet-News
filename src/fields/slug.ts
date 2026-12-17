import type { TextField } from 'payload'

/** English, lowercase, hyphenated. Stable once published (never change a live URL without a 301). */
export const slugField = (description = 'English, lowercase, hyphens only. Do not change after publishing.'): TextField => ({
  name: 'slug',
  label: 'URL',
  type: 'text',
  required: true,
  unique: true,
  index: true,
  admin: { position: 'sidebar', description },
  hooks: { beforeValidate: [({ value }) => (typeof value === 'string' ? value.replace(/-+$/, '') : value)] }, // a trailing hyphen (typed space) is dropped
  validate: (v: unknown) =>
    typeof v === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*-?$/.test(v)
      ? true
      : 'Use lowercase English letters, numbers and single hyphens (e.g. gold-price-today-falls)',
})
