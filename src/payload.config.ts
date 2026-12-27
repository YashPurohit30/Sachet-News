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
import { NewsFlashes } from './collections/NewsFlashes'
import { Tags } from './collections/Tags'
import { ActivityLog } from './collections/ActivityLog'
import { articleReviewEndpoint } from './endpoints/articleReview'
import { mediaUnusedEndpoint } from './endpoints/mediaUnused'
import { PushNotifications } from './collections/PushNotifications'
import { SiteSettings } from './globals/SiteSettings'
import { cloudinaryAdapter, cloudinaryEnabled } from './storage/cloudinary'
import { editorNav, isEditorOrAdmin } from './access'
import { displayOrderEndpoint } from './endpoints/displayOrder'
import { breakingEndpoint } from './endpoints/breaking'
import { pendingApprovalEndpoint } from './endpoints/pendingApproval'
import { publishAllEndpoint, publishAllPreviewEndpoint } from './endpoints/publishAll'
import { scheduleStoryEndpoint, scheduleStoryGetEndpoint } from './endpoints/scheduleStory'
import { logoutUserEndpoint } from './endpoints/logoutUser'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ' – Sachet Today CMS' },
    timezones: {
      defaultTimezone: 'Asia/Kolkata',
      supportedTimezones: [
        { label: 'India (IST)', value: 'Asia/Kolkata' },
        { label: 'UTC', value: 'UTC' },
        { label: 'Dubai', value: 'Asia/Dubai' },
        { label: 'London', value: 'Europe/London' },
        { label: 'New York', value: 'America/New_York' },
      ],
    },
    components: {
      beforeNavLinks: ['@/components/admin/NavShortcuts'],
      afterNavLinks: ['@/components/admin/LogoutLink'],
      providers: ['@/components/admin/PasswordEye'],
      views: {
        breakingNews: { Component: '@/components/admin/BreakingNewsView', path: '/breaking-news' },
        newsFlash: { Component: '@/components/admin/NewsFlashView', path: '/news-flash' },
        banners: { Component: '@/components/admin/BannersView', path: '/banners' },
        postApproval: { Component: '@/components/admin/PostApprovalView', path: '/post-approval' },
        displayOrder: { Component: '@/components/admin/DisplayOrderView', path: '/display-order' },
        unusedMedia: { Component: '@/components/admin/UnusedMediaView', path: '/unused-media' },
      },
      beforeDashboard: ['@/components/admin/QuickActions'],
      graphics: { Logo: '@/components/admin/AdminLogo', Icon: '@/components/admin/AdminIcon' },
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
  },
  collections: [Articles, WebStories, Horoscopes, Categories, Authors, Tags, PushNotifications, Pages, Media, Banners, NewsFlashes, Subscribers, Users, ActivityLog],
  endpoints: [breakingEndpoint, pendingApprovalEndpoint, publishAllPreviewEndpoint, publishAllEndpoint, scheduleStoryGetEndpoint, scheduleStoryEndpoint, displayOrderEndpoint, logoutUserEndpoint, articleReviewEndpoint, mediaUnusedEndpoint],
  // Scheduled publishing: a cron (GitHub Actions / Vercel cron) calls /api/payload-jobs/run with the CRON_SECRET.
  jobs: {
    access: {
      run: ({ req }: { req: { user?: { role?: string } | null; headers: Headers } }) => {
        if (req.user?.role === 'admin' || req.user?.role === 'editor') return true
        const secret = process.env.CRON_SECRET
        return Boolean(secret) && req.headers.get('authorization') === `Bearer ${secret}`
      },
    },
  },
  globals: [SiteSettings],
  // GraphQL is not used (site and admin use the REST API / Local API) and could not even build its schema
  // (the fact-check rating option "true" is not a valid GraphQL enum name). Off = one less public endpoint.
  graphQL: { disable: true },
  editor: lexicalEditor(),
  // Largest upload: 90 MB (story videos; photos are shrunk on upload anyway). Cloudinary's free plan takes videos up to 100 MB.
  upload: { limits: { fileSize: 90 * 1024 * 1024 } },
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
      overrides: { admin: { group: false, hidden: editorNav }, access: { read: isEditorOrAdmin, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isEditorOrAdmin } },
    }),
    // Photos go to Cloudinary when CLOUDINARY_* env vars are set; otherwise local disk (development).
    cloudStoragePlugin({
      enabled: cloudinaryEnabled,
      collections: { media: { adapter: cloudinaryAdapter(), disableLocalStorage: true, disablePayloadAccessControl: true } },
    }),
  ],
})
