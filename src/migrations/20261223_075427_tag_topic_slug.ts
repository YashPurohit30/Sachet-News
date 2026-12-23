import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'
import { slugify } from '../lib/slugify'

// Topic pages (/topic/<slug>): adds the tag URL and fills it for existing tags from their names (Hindi is
// transliterated; a clash gets -2, -3 …). Plain SQL updates, so no hooks or versions run.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "tags" ADD COLUMN "slug" varchar;
  ALTER TABLE "_tags_v" ADD COLUMN "version_slug" varchar;
  CREATE UNIQUE INDEX "tags_slug_idx" ON "tags" USING btree ("slug");
  CREATE INDEX "_tags_v_version_version_slug_idx" ON "_tags_v" USING btree ("version_slug");`)

  const res = (await db.execute(sql`SELECT "id", "name" FROM "tags" ORDER BY "id"`)) as unknown as { rows: { id: number; name: string }[] }
  const used = new Set<string>()
  for (const t of res.rows) {
    const base = slugify(t.name ?? '') || `topic-${t.id}`
    let slug = base
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`
    used.add(slug)
    await db.execute(sql`UPDATE "tags" SET "slug" = ${slug} WHERE "id" = ${t.id}`)
  }
  payload.logger.info(`tag topic URLs filled: ${res.rows.length}`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "tags_slug_idx";
  DROP INDEX "_tags_v_version_version_slug_idx";
  ALTER TABLE "tags" DROP COLUMN "slug";
  ALTER TABLE "_tags_v" DROP COLUMN "version_slug";`)
}
