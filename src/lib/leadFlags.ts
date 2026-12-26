import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

/**
 * Display Order (articles.featured / featuredRank) is a flag of the live story, not part of its text. Raghav 2026-12-26:
 * a story with a newer saved draft (an edit not yet published) could not be put in Display Order. A normal update would
 * apply the change on top of that draft, so the flags are written straight to the live row and to every saved version of
 * the story: the draft stays a draft, its text is untouched, and publishing it later keeps the order.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (payload: Payload) => (payload.db as any).drizzle

export async function setLeadFlags(payload: Payload, id: number | string, featured: boolean, rank: number | null) {
  const n = Number(id)
  await db(payload).execute(sql`UPDATE "articles" SET "featured" = ${featured}, "featured_rank" = ${rank} WHERE "id" = ${n}`)
  await db(payload).execute(sql`UPDATE "_articles_v" SET "version_featured" = ${featured}, "version_featured_rank" = ${rank} WHERE "parent_id" = ${n}`)
}

/** The live (published-row) Display Order flags of a story, or null when the story does not exist. */
export async function liveLeadFlags(payload: Payload, id: number | string): Promise<{ featured: boolean; featuredRank: number | null } | null> {
  const rows = (await db(payload).execute(sql`SELECT "featured", "featured_rank" FROM "articles" WHERE "id" = ${Number(id)}`)).rows as { featured: boolean | null; featured_rank: string | number | null }[]
  if (!rows.length) return null
  const r = rows[0]
  return { featured: !!r.featured, featuredRank: r.featured_rank == null ? null : Number(r.featured_rank) }
}
