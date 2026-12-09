import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_banners_placement" AS ENUM('desktop_left_728x90', 'desktop_left_728x180', 'desktop_right_300x50', 'desktop_right_300x250', 'desktop_right_300x600', 'mobile_center_300x50', 'mobile_center_300x250', 'mobile_center_300x600');
  ALTER TYPE "public"."enum_banners_pages" ADD VALUE 'author' BEFORE 'list';
  
  
  ALTER TABLE "banners" ADD COLUMN "placement" "enum_banners_placement" DEFAULT 'desktop_left_728x90' NOT NULL;
  ALTER TABLE "banners" ADD COLUMN "image_id" integer NOT NULL;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "banners_image_idx" ON "banners" USING btree ("image_id");`)
  // Old columns (slot, mobile_image_id, desktop_image_id) are kept for now so the previous deployment keeps working
  // while this one rolls out; they are dropped by a later cleanup migration.
  await db.execute(sql`
   ALTER TABLE "banners" ALTER COLUMN "slot" DROP NOT NULL;
  ALTER TABLE "banners" ALTER COLUMN "mobile_image_id" DROP NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_banners_slot" AS ENUM('top', 'mid', 'in');
  ALTER TABLE "banners" DROP CONSTRAINT "banners_image_id_media_id_fk";
  
  ALTER TABLE "banners_pages" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_banners_pages";
  CREATE TYPE "public"."enum_banners_pages" AS ENUM('home', 'category', 'article', 'list');
  ALTER TABLE "banners_pages" ALTER COLUMN "value" SET DATA TYPE "public"."enum_banners_pages" USING "value"::"public"."enum_banners_pages";
  DROP INDEX "banners_image_idx";
  ALTER TABLE "banners" ADD COLUMN "slot" "enum_banners_slot" DEFAULT 'top' NOT NULL;
  ALTER TABLE "banners" ADD COLUMN "mobile_image_id" integer NOT NULL;
  ALTER TABLE "banners" ADD COLUMN "desktop_image_id" integer;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_mobile_image_id_media_id_fk" FOREIGN KEY ("mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_desktop_image_id_media_id_fk" FOREIGN KEY ("desktop_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "banners_mobile_image_idx" ON "banners" USING btree ("mobile_image_id");
  CREATE INDEX "banners_desktop_image_idx" ON "banners" USING btree ("desktop_image_id");
  ALTER TABLE "banners" DROP COLUMN "placement";
  ALTER TABLE "banners" DROP COLUMN "image_id";
  DROP TYPE "public"."enum_banners_placement";`)
}
