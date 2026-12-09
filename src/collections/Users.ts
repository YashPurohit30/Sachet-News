import type { CollectionConfig } from 'payload'
import { adminOnlyNav, isAdmin, isAdminField } from '../access'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'यूज़र (User)', plural: 'यूज़र्स (Users)' },
  admin: { useAsTitle: 'email', group: 'Team', hidden: adminOnlyNav, defaultColumns: ['name', 'email', 'role'] },
  auth: true,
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
