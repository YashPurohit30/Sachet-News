import type { Access, FieldAccess } from 'payload'

/**
 * Two roles only (client decision 2026-12-07): admin (developer) and editor (owner/newsroom).
 * Both have FULL access – the editor can do everything the admin can. The names below are kept
 * so collections read clearly; every one of them means "a logged-in admin or editor".
 */
type Role = 'admin' | 'editor'
const roleOf = (user: unknown): Role | null => {
  const r = (user as { role?: string } | null)?.role
  return r === 'admin' || r === 'editor' ? r : null
}
const isTeam = (user: unknown) => roleOf(user) !== null

export const isAdmin: Access = ({ req }) => isTeam(req.user)
export const isAdminField: FieldAccess = ({ req }) => isTeam(req.user)
export const isStaff: Access = ({ req }) => isTeam(req.user)
export const isEditorOrAdmin: Access = ({ req }) => isTeam(req.user)

/** Public can read published content only; the team can read everything (drafts too). */
export const publishedOrStaff: Access = ({ req }) => {
  if (isTeam(req.user)) return true
  return { _status: { equals: 'published' } }
}
