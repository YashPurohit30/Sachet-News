import type { Access, FieldAccess } from 'payload'

type Role = 'admin' | 'editor' | 'reporter'
const roleOf = (user: unknown): Role | null => (user as { role?: Role } | null)?.role ?? null

export const isAdmin: Access = ({ req }) => roleOf(req.user) === 'admin'
export const isAdminField: FieldAccess = ({ req }) => roleOf(req.user) === 'admin'
export const isStaff: Access = ({ req }) => roleOf(req.user) !== null

/** admin + editor can publish / manage everything; reporters can only write drafts. */
export const isEditorOrAdmin: Access = ({ req }) => {
  const r = roleOf(req.user)
  return r === 'admin' || r === 'editor'
}

/** Public can read published content only; staff can read everything (drafts too). */
export const publishedOrStaff: Access = ({ req }) => {
  if (roleOf(req.user)) return true
  return { _status: { equals: 'published' } }
}
