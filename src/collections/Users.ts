import { APIError, type CollectionConfig } from 'payload'
import { adminOnlyNav, isAdmin, isAdminField } from '../access'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'User', plural: 'Users' },
  admin: { useAsTitle: 'email', group: 'Team', hidden: adminOnlyNav, defaultColumns: ['name', 'email', 'role', 'designation', 'active'] },
  // Relaxed on request: 20 wrong passwords before a lock, and the lock lasts only 2 minutes (default was 5 attempts / 10 minutes).
  auth: { maxLoginAttempts: 20, lockTime: 2 * 60 * 1000 },
  hooks: {
    // The website renders the Author profile, so a bio saved here is copied onto the linked Author (the author page then shows it).
    afterChange: [
      async ({ doc, req }) => {
        const bio = typeof doc.bio === 'string' ? doc.bio.trim() : ''
        const ap = doc.authorProfile as { id?: number | string } | number | string | null | undefined
        const authorId = ap && typeof ap === 'object' ? ap.id : ap
        if (!bio || !authorId) return doc
        const current = await req.payload.findByID({ collection: 'authors', id: authorId, depth: 0, overrideAccess: true, req })
        if (current.bio !== bio) await req.payload.update({ collection: 'authors', id: authorId, data: { bio }, overrideAccess: true, req })
        return doc
      },
    ],
    // Inactive team members cannot log in.
    beforeLogin: [
      ({ user }) => {
        if ((user as { active?: boolean }).active === false) throw new APIError('This account is inactive. Contact the admin.', 403)
      },
    ],
  },
  access: {
    // Anyone logged in may read the user list (needed for pickers); only admin manages accounts.
    read: ({ req }) => Boolean(req.user),
    // Allow creating the very first user (admin) from the empty /admin screen.
    create: async ({ req }) => {
      if ((req.user as { role?: string } | null)?.role === 'admin') return true
      const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
      return totalDocs === 0
    },
    update: ({ req, id }) => (req.user as { role?: string } | null)?.role === 'admin' || req.user?.id === id,
    delete: isAdmin,
  },
  fields: [
    { name: 'name', type: 'text' },
    { name: 'designation', type: 'text', label: 'Designation (e.g. Sub-Editor, Intern)', access: { update: isAdminField } },
    { name: 'phone', type: 'text', label: 'Contact number', access: { update: isAdminField, read: ({ req, id, doc }) => (req.user as { role?: string } | null)?.role === 'admin' || (!!req.user && String(req.user.id) === String(id ?? (doc as { id?: unknown } | undefined)?.id)) } }, // only admin and the person see a number
    { name: 'active', type: 'checkbox', defaultValue: true, label: 'Active (untick to block login)', access: { update: isAdminField } },
    { name: 'authorProfile', type: 'relationship', relationTo: 'authors', label: 'Author profile (byline)', access: { update: isAdminField }, admin: { description: 'New stories by this person get this byline by default.' } },
    {
      name: 'bio',
      type: 'textarea',
      label: 'Bio (shown on the website under the author name)',
      maxLength: 600,
      admin: { description: 'Short real bio. After Save it is copied to the linked Author profile, so it shows on the author page. Leave empty to keep the Author profile bio as it is.' },
      hooks: {
        // Nothing saved here yet: show the linked Author profile's current bio, so the person edits what the website shows.
        afterRead: [
          async ({ value, data, req }) => {
            if (typeof value === 'string' && value.trim()) return value
            const ap = (data as { authorProfile?: { id?: number | string; bio?: string } | number | string | null } | undefined)?.authorProfile
            if (ap && typeof ap === 'object' && typeof ap.bio === 'string') return ap.bio
            if (ap == null || typeof ap === 'object') return value
            const author = await req.payload.findByID({ collection: 'authors', id: ap, depth: 0, overrideAccess: true, req, select: { bio: true } }).catch(() => null)
            return author?.bio ?? value
          },
        ],
      },
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'admin', // first user becomes admin; create others explicitly
      saveToJWT: true,
      options: [
        { label: 'Admin – everything (incl. Banners, Team)', value: 'admin' },
        { label: 'Editor – newsroom, can publish', value: 'editor' },
        { label: 'Writer / Intern – cannot publish, sends for approval', value: 'reporter' },
      ],
      access: { update: isAdminField },
      admin: { description: 'Role change: select + Save. Then use "Log out this user everywhere" below so it applies at once.' },
    },
    { name: 'sessionControls', type: 'ui', admin: { components: { Field: '@/components/admin/UserSessionButton' } } },
  ],
}
