import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "articles" ADD COLUMN "live_ended" boolean DEFAULT false;
  ALTER TABLE "_articles_v" ADD COLUMN "version_live_ended" boolean DEFAULT false;
  ALTER TABLE "site_settings" ADD COLUMN "ads_txt" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "articles" DROP COLUMN "live_ended";
  ALTER TABLE "_articles_v" DROP COLUMN "version_live_ended";
  ALTER TABLE "site_settings" DROP COLUMN "ads_txt";`)
}
