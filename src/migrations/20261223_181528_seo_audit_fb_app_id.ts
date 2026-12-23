import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// SEO audit 2026-12-23: Facebook App ID setting (fb:app_id tag) and trimmed tag names.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ADD COLUMN "facebook_app_id" varchar;`)
  // SEO audit: tag names with stray spaces ("Us tarrif ") are trimmed – unless the trimmed name is already another tag.
  await db.execute(sql`
   UPDATE "tags" t SET "name" = btrim(regexp_replace(t."name", '[[:space:]]+', ' ', 'g'))
   WHERE t."name" <> btrim(regexp_replace(t."name", '[[:space:]]+', ' ', 'g'))
     AND NOT EXISTS (SELECT 1 FROM "tags" o WHERE o."id" <> t."id" AND o."name" = btrim(regexp_replace(t."name", '[[:space:]]+', ' ', 'g')));`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" DROP COLUMN "facebook_app_id";`)
}
