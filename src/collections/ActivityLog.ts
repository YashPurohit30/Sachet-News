import type { CollectionConfig } from 'payload'
import { editorNav, isEditorOrAdmin } from '../access'

/** Newsroom activity log: who created / edited / sent / approved / published / rejected / trashed which story. Admin read-only. */
export const ActivityLog: CollectionConfig = {
  slug: 'activity-log',
  labels: { singular: 'Activity', plural: 'Activity Log' },
  admin: { useAsTitle: 'summary', group: 'Team', hidden: editorNav, defaultColumns: ['createdAt', 'userName', 'action', 'articleTitle'], description: 'Record of who did what on stories. Read-only.' },
  defaultSort: '-createdAt',
  // Written only by server code (local API bypasses access); nobody can edit or delete entries from the panel.
  access: { read: isEditorOrAdmin, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'action', type: 'select', required: true, index: true, options: ['created', 'saved draft', 'edited', 'sent for approval', 'approved & published', 'published', 'sent back for revision', 'rejected', 'scheduled', 'moved to trash', 'restored'].map((v) => ({ label: v, value: v })) },
    { name: 'articleId', type: 'number', index: true },
    { name: 'articleTitle', type: 'text' },
    { name: 'user', type: 'relationship', relationTo: 'users' },
    { name: 'userName', type: 'text' },
    { name: 'note', type: 'text' },
    { name: 'summary', type: 'text', admin: { hidden: true } },
  ],
}
