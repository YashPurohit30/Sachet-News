import type { CollectionConfig } from 'payload'
import { isEditorOrAdmin, isStaff } from '../access'

// Images: own / licensed / free sources only (see SEO guidelines). Alt text + credit are required.
// Storage: Cloudinary when CLOUDINARY_* env vars are set (production), local disk otherwise (development).
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Media', plural: 'Media Library' },
  admin: { group: 'Content Creation', description: 'Story photos: 1280×720 px (16:9 landscape). Other sizes are cropped from the centre to 16:9. Fixed-size banners need the exact size of their placement ("Any size" ads take any picture). Videos for inside a story: MP4 or WebM, up to 90 MB.' },
  access: { read: () => true, create: isStaff, update: isEditorOrAdmin, delete: isEditorOrAdmin },
  upload: {
    // Real photo formats, plus MP4 / WebM videos for inside a story (Raghav 2026-12-26; other upload fields pick images only).
    // No SVG: an SVG can carry a script that would run on our own domain once photos are served from it.
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'video/mp4', 'video/webm'],
    imageSizes: [
      { name: 'thumb', width: 400, height: 225, position: 'centre' },
      { name: 'card', width: 800, height: 450, position: 'centre' },
      { name: 'hero', width: 1280, height: 720, position: 'centre' }, // standard story photo 1280×720 (16:9, same as News Nation); also satisfies Google News / Discover (>=1200px wide)
    ],
    adminThumbnail: 'thumb',
    // Camera-size photos (4000 px, 3–8 MB) are shrunk on upload to at most 1600 px on the longer side: still sharp on
    // any screen and above the 1280 px story size, but about a third of the space (Cloudinary free plan lasts longer).
    resizeOptions: { width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true },
  },
  fields: [
    { name: 'alt', type: 'text', required: true, label: 'Alt text (describe the image)' },
    { name: 'caption', type: 'text' },
    {
      name: 'credit',
      type: 'text',
      required: true,
      label: 'Credit / source',
      admin: { description: 'e.g. Photo: Sachet Today, PIB, Unsplash/<name>. Never copy images from Google.' },
    },
    // The cloud-storage plugin adds this column only when Cloudinary is on. Declaring it always keeps the
    // database schema (and migrations) identical with and without Cloudinary. The plugin replaces this field.
    { name: '_objectKey', type: 'text', admin: { hidden: true, readOnly: true } },
  ],
}
