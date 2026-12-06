import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access'

// Images: own / licensed / free sources only (see SEO guidelines). Alt text + credit are required.
// Storage: Cloudinary when CLOUDINARY_* env vars are set (production), local disk otherwise (development).
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'मीडिया (Media)', plural: 'मीडिया (Media)' },
  admin: { group: 'Content Creation' },
  access: { read: () => true, create: isStaff, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  upload: {
    mimeTypes: ['image/*'],
    imageSizes: [
      { name: 'thumb', width: 400, height: 225, position: 'centre' },
      { name: 'card', width: 800, height: 450, position: 'centre' },
      { name: 'hero', width: 1200, height: 675, position: 'centre' }, // Google News / Discover: >=1200px wide
    ],
    adminThumbnail: 'thumb',
  },
  fields: [
    { name: 'alt', type: 'text', required: true, label: 'Alt text (describe the image)' },
    { name: 'caption', type: 'text' },
    {
      name: 'credit',
      type: 'text',
      required: true,
      label: 'Credit / source',
      admin: { description: 'e.g. फ़ोटो: सचेत न्यूज़, PIB, Unsplash/<name>. Never copy images from Google.' },
    },
    // The cloud-storage plugin adds this column only when Cloudinary is on. Declaring it always keeps the
    // database schema (and migrations) identical with and without Cloudinary. The plugin replaces this field.
    { name: '_objectKey', type: 'text', admin: { hidden: true, readOnly: true } },
  ],
}
