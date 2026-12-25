import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Tagline spelling (client 2026-12-26): "आपका जागरुकता" → "आपकी जागरूकता". Also fixes the saved Site settings value when it
// still holds exactly the old text (a tagline the team typed themselves is left alone).
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ALTER COLUMN "tagline" SET DEFAULT 'आपकी जागरूकता, देश की ताकत';
  UPDATE "site_settings" SET "tagline" = 'आपकी जागरूकता, देश की ताकत' WHERE "tagline" = 'आपका जागरुकता, देश की ताकत';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ALTER COLUMN "tagline" SET DEFAULT 'आपका जागरुकता, देश की ताकत';`)
}
