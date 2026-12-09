import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

export type UnusedImage = { id: number; filename: string; filesize: number | null; createdAt: string; url: string | null }

/**
 * Images that nothing refers to. Checks every foreign key that points at "media" (hero, OG, author photo, banners…)
 * and rich-text bodies / other JSON columns (images inserted inside article text). When unsure it counts the image as USED.
 */
export async function findUnusedMedia(payload: Payload): Promise<UnusedImage[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = (payload.db as any).drizzle
  const fks = (await db.execute(sql`
    SELECT kcu.table_name AS t, kcu.column_name AS c
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY' AND ccu.table_name = 'media' AND tc.table_schema = 'public'
      AND kcu.table_name NOT LIKE 'payload_%'`)).rows as { t: string; c: string }[]
  const jsons = (await db.execute(sql`
    SELECT table_name AS t, column_name AS c FROM information_schema.columns
    WHERE table_schema = 'public' AND data_type = 'jsonb' AND table_name NOT LIKE 'payload_%'`)).rows as { t: string; c: string }[]
  const ident = (s: string) => `"${s.replace(/"/g, '')}"`
  const used = fks.map((f) => `SELECT ${ident(f.c)} AS id FROM ${ident(f.t)} WHERE ${ident(f.c)} IS NOT NULL`)
  // JSON bodies: every number that appears as "value":<n> counts as a possible image reference.
  const jsonUsed = jsons.map((j) => `SELECT (m[1])::int AS id FROM ${ident(j.t)}, regexp_matches(${ident(j.c)}::text, '"value": ?"?([0-9]+)', 'g') AS m`)
  const union = [...used, ...jsonUsed].join(' UNION ')
  const rows = (await db.execute(sql.raw(`SELECT m.id, m.filename, m.filesize, m.created_at, m.url FROM media m ${union ? `WHERE m.id NOT IN (${union})` : ''} ORDER BY m.created_at DESC LIMIT 200`))).rows as { id: number; filename: string; filesize: number | null; created_at: string; url: string | null }[]
  return rows.map((r) => ({ id: r.id, filename: r.filename, filesize: r.filesize, createdAt: new Date(r.created_at).toISOString(), url: r.url }))
}
