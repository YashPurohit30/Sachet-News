import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Category names (Raghav 2026-12-26): "दिल्ली-एनसीआर" → "दिल्ली-NCR", "यूटिलिटी" → "Utility". Only rows that still have the
// old name change (a name the team set themselves is left alone). URLs (slugs) stay the same.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "categories" SET "name" = 'दिल्ली-NCR' WHERE "slug" = 'delhi-ncr' AND "name" = 'दिल्ली-एनसीआर';
  UPDATE "categories" SET "name" = 'Utility' WHERE "slug" = 'utility' AND "name" = 'यूटिलिटी';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   UPDATE "categories" SET "name" = 'दिल्ली-एनसीआर' WHERE "slug" = 'delhi-ncr' AND "name" = 'दिल्ली-NCR';
  UPDATE "categories" SET "name" = 'यूटिलिटी' WHERE "slug" = 'utility' AND "name" = 'Utility';`)
}
