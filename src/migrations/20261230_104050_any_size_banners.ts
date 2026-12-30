import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_banners_device" AS ENUM('both', 'desktop', 'mobile');
  ALTER TYPE "public"."enum_banners_placement" ADD VALUE 'any_story_middle';
  ALTER TYPE "public"."enum_banners_placement" ADD VALUE 'any_story_end';
  ALTER TYPE "public"."enum_banners_placement" ADD VALUE 'any_page_top';
  ALTER TABLE "banners" ADD COLUMN "device" "enum_banners_device" DEFAULT 'both';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DELETE FROM "banners" WHERE "placement"::text LIKE 'any_%'; -- "Any size" ads cannot exist in the old placement list
  ALTER TABLE "banners" ALTER COLUMN "placement" SET DATA TYPE text;
  ALTER TABLE "banners" ALTER COLUMN "placement" SET DEFAULT 'desktop_left_728x90'::text;
  DROP TYPE "public"."enum_banners_placement";
  CREATE TYPE "public"."enum_banners_placement" AS ENUM('desktop_left_728x90', 'desktop_left_728x180', 'desktop_right_300x50', 'desktop_right_300x250', 'desktop_right_300x600', 'mobile_center_300x50', 'mobile_center_300x250', 'mobile_center_300x600');
  ALTER TABLE "banners" ALTER COLUMN "placement" SET DEFAULT 'desktop_left_728x90'::"public"."enum_banners_placement";
  ALTER TABLE "banners" ALTER COLUMN "placement" SET DATA TYPE "public"."enum_banners_placement" USING "placement"::"public"."enum_banners_placement";
  ALTER TABLE "banners" DROP COLUMN "device";
  DROP TYPE "public"."enum_banners_device";`)
}
