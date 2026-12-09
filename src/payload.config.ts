import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import { redirectsPlugin } from '@payloadcms/plugin-redirects'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Categories } from './collections/Categories'
import { Authors } from './collections/Authors'
import { Articles } from './collections/Articles'
import { Pages } from './collections/Pages'
import { WebStories } from './collections/WebStories'
import { Horoscopes } from './collections/Horoscopes'
import { Subscribers } from './collections/Subscribers'
import { Banners } from './collections/Banners'
import { Tags } from './collections/Tags'
import { PushNotifications } from './collections/PushNotifications'
import { SiteSettings } from './globals/SiteSettings'
import { cloudinaryAdapter, cloudinaryEnabled } from './storage/cloudinary'
import { editorNav, isAdmin, isEditorOrAdmin } from './access'
import { displayOrderEndpoint } from './endpoints/displayOrder'
import { logoutUserEndpoint } from './endpoints/logoutUser'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' – Sachet News CMS' },
    components: {
      beforeNavLinks: ['@/components/admin/NavShortcuts'],
      views: { displayOrder: { Component: '@/components/admin/DisplayOrderView', path: '/display-order' } },
      beforeDashboard: ['@/components/admin/QuickActions'],
      graphics: { Logo: '@/components/admin/AdminLogo', Icon: '@/components/admin/AdminIcon' },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Articles, WebStories, Horoscopes, Categories, Authors, Tags, PushNotifications, Pages, Media, Banners, Subscribers, Users],
  endpoints: [displayOrderEndpoint, logoutUserEndpoint],
  globals: [SiteSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    // Dev: schema auto-sync. Production: never auto-change the DB – run `npm run migrate` (see docs/20-deployment.md).
    push: process.env.NODE_ENV !== 'production',
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  sharp,
  plugins: [
    // 301/302 redirect manager (editor adds old URL → new page). Applied by src/lib/redirects.ts on 404.
    redirectsPlugin({
      collections: ['articles', 'pages'],
      redirectTypes: ['301', '302'],
      overrides: { admin: { group: 'Content Distribution', hidden: editorNav }, access: { read: isEditorOrAdmin, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isAdmin } },
    }),
    // Photos go to Cloudinary when CLOUDINARY_* env vars are set; otherwise local disk (development).
    cloudStoragePlugin({
      enabled: cloudinaryEnabled,
      collections: { media: { adapter: cloudinaryAdapter(), disableLocalStorage: true, disablePayloadAccessControl: true } },
    }),
  ],
})
