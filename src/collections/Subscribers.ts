import type { CollectionConfig } from 'payload'
import { editorNav, isAdmin, isEditorOrAdmin } from '../access'

// Newsletter emails collected by POST /subscribe (src/app/subscribe/route.ts). Export to Brevo/MailerLite later.
// Privacy: store only what is needed; admin can delete any entry on request (DPDP Act).
export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  labels: { singular: 'सब्सक्राइबर (Subscriber)', plural: 'सब्सक्राइबर्स (Subscribers)' },
  admin: { useAsTitle: 'email', group: 'Content Distribution', hidden: editorNav, defaultColumns: ['email', 'createdAt'] },
  // No public access: the route handler writes with overrideAccess.
  access: { read: isEditorOrAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true, index: true },
    { name: 'consent', type: 'checkbox', defaultValue: true, admin: { description: 'User submitted the form themselves' } },
  ],
}
