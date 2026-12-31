import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "banners" ADD COLUMN "created_by_id" integer;
  ALTER TABLE "banners" ADD COLUMN "removed_at" timestamp(3) with time zone;
  ALTER TABLE "banners" ADD COLUMN "removed_by_id" integer;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_removed_by_id_users_id_fk" FOREIGN KEY ("removed_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "banners_created_by_idx" ON "banners" USING btree ("created_by_id");
  CREATE INDEX "banners_removed_by_idx" ON "banners" USING btree ("removed_by_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "banners" DROP CONSTRAINT "banners_created_by_id_users_id_fk";
  
  ALTER TABLE "banners" DROP CONSTRAINT "banners_removed_by_id_users_id_fk";
  
  DROP INDEX "banners_created_by_idx";
  DROP INDEX "banners_removed_by_idx";
  ALTER TABLE "banners" DROP COLUMN "created_by_id";
  ALTER TABLE "banners" DROP COLUMN "removed_at";
  ALTER TABLE "banners" DROP COLUMN "removed_by_id";`)
}
