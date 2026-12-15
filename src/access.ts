import type { Access, FieldAccess } from 'payload'

/**
 * Three roles (client's list, 2026-12-07):
 * - admin    : everything – incl. Team (users and roles), ads.txt / publisher identity, subscribers, deleting categories, force logout.
 * - editor   : (2026-12-16) almost admin: posts, categories, media, Banners, display order, publish/approve, delete stories/tags/pages/banners, Activity Log. No Team, no role changes.
 * - reporter : writer / intern – full article writing, but cannot publish ("Send for approval" instead).
 */
type Role = 'admin' | 'editor' | 'reporter'
const roleOf = (user: unknown): Role | null => {
  const r = (user as { role?: string } | null)?.role
  return r === 'admin' || r === 'editor' || r === 'reporter' ? r : null
}

export const isAdmin: Access = ({ req }) => roleOf(req.user) === 'admin'
export const isAdminField: FieldAccess = ({ req }) => roleOf(req.user) === 'admin'
/** Any logged-in team member (admin, editor or reporter). */
export const isStaff: Access = ({ req }) => roleOf(req.user) !== null
/** admin + editor can publish / manage; reporters cannot. */
export const isEditorOrAdmin: Access = ({ req }) => {
  const r = roleOf(req.user)
  return r === 'admin' || r === 'editor'
}

/** Public can read published content only; staff can read everything (drafts too). */
export const publishedOrStaff: Access = ({ req }) => {
  if (roleOf(req.user)) return true
  return { _status: { equals: 'published' } }
}

/**
 * Sidebar visibility (admin.hidden). Hiding is only the menu – real protection is the access rules above.
 * adminOnlyNav: shown to admin only. editorNav: hidden from reporters (writers see just their posts + media).
 */
export const adminOnlyNav = ({ user }: { user?: unknown }) => roleOf(user) !== 'admin'
export const editorNav = ({ user }: { user?: unknown }) => roleOf(user) === 'reporter'
