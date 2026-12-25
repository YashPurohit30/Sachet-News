import type { Payload } from 'payload'

/**
 * Refresh cached pages the moment a story is published / updated / unpublished, so readers and Googlebot
 * never wait for the 60 s ISR window. No-op outside the Next.js server (seed scripts, CLI).
 */
export async function refreshArticlePaths(payload: Payload, docs: { slug?: string | null; category?: unknown; additionalCategories?: unknown[] | null; tags?: unknown[] | null }[]) {
  let revalidatePath: (p: string, t?: 'page' | 'layout') => void
  try {
    revalidatePath = (await import('next/cache')).revalidatePath
  } catch {
    return
  }
  const ids = new Set<number>()
  for (const d of docs) for (const c of [d.category, ...(d.additionalCategories ?? [])]) if (c) ids.add(typeof c === 'object' ? (c as { id: number }).id : (c as number))
  const slugs = new Map<number, string>()
  if (ids.size) {
    const { docs: cats } = await payload.find({ collection: 'categories', where: { id: { in: [...ids] } }, depth: 0, limit: 100, pagination: false })
    for (const c of cats) slugs.set(c.id, c.slug)
  }
  const paths = new Set(['/', '/latest', '/live', '/news-flash', '/sitemap.xml', '/news-sitemap.xml', '/rss.xml'])
  for (const d of docs) {
    const primary = d.category ? slugs.get(typeof d.category === 'object' ? (d.category as { id: number }).id : (d.category as number)) : undefined
    if (primary && d.slug) paths.add(`/${primary}/${d.slug}`)
  }
  for (const s of slugs.values()) paths.add(`/${s}`)
  // Topic pages of the story's tags.
  const tagIds = new Set<number>()
  for (const d of docs) for (const t of d.tags ?? []) if (t) tagIds.add(typeof t === 'object' ? (t as { id: number }).id : (t as number))
  if (tagIds.size) {
    const { docs: tags } = await payload.find({ collection: 'tags', where: { id: { in: [...tagIds] } }, depth: 0, limit: 100, pagination: false, overrideAccess: true })
    for (const t of tags) if (t.slug) paths.add(`/topic/${t.slug}`)
  }
  for (const p of paths) {
    try {
      revalidatePath(p)
    } catch {
      /* not inside a request (e.g. CLI) */
    }
  }
}

/** Site-wide change (settings, banners, categories, pages): refresh every cached page. */
export async function refreshAll() {
  try {
    const { revalidatePath } = await import('next/cache')
    revalidatePath('/', 'layout')
  } catch {
    /* outside Next.js (CLI / seed) */
  }
}
