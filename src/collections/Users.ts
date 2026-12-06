import type { CollectionConfig } from 'payload'
import { isAdmin, isAdminField } from '../access'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'यूज़र (User)', plural: 'यूज़र्स (Users)' },
  admin: { useAsTitle: 'email', group: 'Team' },
  auth: true,
  access: {
    // Admin and editor both manage accounts (full access, see access.ts).
    read: ({ req }) => Boolean(req.user),
    // Logged-in team members, or the very first user from the empty /admin screen.
    create: async (args) => {
      if (isAdmin(args)) return true
      const { totalDocs } = await args.req.payload.count({ collection: 'users', overrideAccess: true })
      return totalDocs === 0
    },
    update: isAdmin,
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
        { label: 'Admin (developer) – full access', value: 'admin' },
        { label: 'Editor – full access', value: 'editor' },
      ],
      access: { update: isAdminField },
    },
  ],
}
