import { permanentRedirect, redirect } from 'next/navigation'
import { getPayloadClient } from './site'

/** If the editor created a redirect for this path (Admin → Redirects), follow it (301/302). Call before notFound(). */
export async function followRedirect(path: string): Promise<void> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({ collection: 'redirects', where: { from: { in: [path, path.replace(/\/$/, '')] } }, limit: 1, depth: 1 })
  const r = docs[0]
  if (!r) return
  let to = ''
  if (r.to?.type === 'custom') to = r.to.url ?? ''
  else if (r.to?.reference && typeof r.to.reference.value === 'object') {
    const v = r.to.reference.value as { slug?: string; category?: { slug?: string } | number }
    if (r.to.reference.relationTo === 'pages') to = `/page/${v.slug}`
    else if (r.to.reference.relationTo === 'articles' && v.slug && typeof v.category === 'object') to = `/${v.category.slug}/${v.slug}`
  }
  if (!to) return
  const type = (r as { type?: string }).type
  if (type === '302') redirect(to)
  else permanentRedirect(to)
}
