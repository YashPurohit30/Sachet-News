/** Shared by the Banners screen tabs (BannersManager, FlexBanners, BannerHistory). */

export const dateOnly = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-CA') : '') // yyyy-mm-dd, local
export const endOfDay = (d: string) => (d ? new Date(`${d}T23:59:59`).toISOString() : null)

/** A typed expiry that is already over hides the banner at once (2026-12-31: "23-01-2017" typed for 2027).
 *  An old date saved earlier may stay, so a banner can still be paused or removed. */
export const pastExpiry = (d: string, saved: string | null) =>
  d && d !== dateOnly(saved) && new Date(`${d}T23:59:59`) < new Date() ? `The expiry date ${d.split('-').reverse().join('-')} has already passed. Pick a future date.` : ''

export async function api(path: string, init: RequestInit = {}) {
  const r = await fetch(`/api${path}`, { credentials: 'include', ...init })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j?.errors?.[0]?.data?.errors?.[0]?.message || j?.errors?.[0]?.message || j?.error || `Error ${r.status}`)
  return j
}

/** "Remove": the banner leaves the website and the edit tabs but stays in History (the server notes who removed it, and when). */
export const retire = (id: number | string) =>
  api(`/banners/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ removedAt: new Date().toISOString() }) })
