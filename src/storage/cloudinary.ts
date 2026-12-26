import { v2 as cloudinary } from 'cloudinary'
import type { Adapter, GenerateURL } from '@payloadcms/plugin-cloud-storage/types'

/**
 * Cloudinary storage for Payload uploads (auto WebP/AVIF + resizing on delivery).
 * Enabled only when CLOUDINARY_CLOUD_NAME / _API_KEY / _API_SECRET are set (see payload.config.ts);
 * otherwise uploads stay on local disk (fine for development).
 * Files are stored under the folder "sachet/<collection>/..." with the Payload filename as the public id.
 */
export const cloudinaryEnabled = Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)

const publicIdOf = (path: string) => path.replace(/\.[^./]+$/, '')
/** Videos (MP4 / WebM, story videos) live under Cloudinary's "video" type; everything else is an image. */
const kindOf = (filename: string): 'image' | 'video' => (/\.(mp4|webm)$/i.test(filename) ? 'video' : 'image')

const generateURL: GenerateURL = ({ filename, prefix }) => {
  const path = [process.env.CLOUDINARY_FOLDER || 'sachet', prefix, filename].filter(Boolean).join('/')
  return `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/${kindOf(filename)}/upload/${path}`
}

export const cloudinaryAdapter = (): Adapter => ({ collection, prefix }) => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  })
  const folder = process.env.CLOUDINARY_FOLDER || 'sachet'
  const full = (name: string) => [folder, prefix, name].filter(Boolean).join('/')
  return {
    name: 'cloudinary',
    generateURL,
    handleUpload: async ({ file }) => {
      await new Promise<void>((resolve, reject) => {
        cloudinary.uploader
          .upload_stream({ public_id: publicIdOf(full(file.filename)), resource_type: kindOf(file.filename), overwrite: true, unique_filename: false }, (err) => (err ? reject(err) : resolve()))
          .end(file.buffer)
      })
    },
    handleDelete: async ({ filename }) => {
      await cloudinary.uploader.destroy(publicIdOf(full(filename)), { resource_type: kindOf(filename) })
    },
    // With disablePayloadAccessControl the browser loads Cloudinary URLs directly; this is only a fallback.
    staticHandler: async (_req, { params }) => Response.redirect(await generateURL({ collection, data: {}, filename: params.filename, prefix } as never), 302),
  }
}
