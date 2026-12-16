import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ALTER COLUMN "tagline" SET DEFAULT 'आपका जागरुकता, देश की ताकत';
  ALTER TABLE "categories" ADD COLUMN "show_in_menu" boolean DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings" ALTER COLUMN "tagline" SET DEFAULT 'सच के साथ, हर पल सचेत';
  ALTER TABLE "categories" DROP COLUMN "show_in_menu";`)
}
