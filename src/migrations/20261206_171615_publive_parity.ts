import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_banners_pages" AS ENUM('home', 'category', 'article', 'list');
  CREATE TYPE "public"."enum_banners_slot" AS ENUM('top', 'mid', 'in');
  CREATE TABLE "articles_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE "_articles_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  CREATE TABLE "banners_pages" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_banners_pages",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "banners" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"slot" "enum_banners_slot" DEFAULT 'top' NOT NULL,
  	"mobile_image_id" integer NOT NULL,
  	"desktop_image_id" integer,
  	"url" varchar,
  	"starts_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone,
  	"priority" numeric DEFAULT 0,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "banners_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"categories_id" integer
  );
  
  ALTER TABLE "articles" ADD COLUMN "focus_keyphrase" varchar;
  ALTER TABLE "articles" ADD COLUMN "og_title" varchar;
  ALTER TABLE "articles" ADD COLUMN "og_description" varchar;
  ALTER TABLE "articles" ADD COLUMN "twitter_title" varchar;
  ALTER TABLE "articles" ADD COLUMN "twitter_description" varchar;
  ALTER TABLE "articles" ADD COLUMN "canonical_url" varchar;
  ALTER TABLE "articles" ADD COLUMN "needs_approval" boolean DEFAULT false;
  ALTER TABLE "articles" ADD COLUMN "hide_author" boolean DEFAULT false;
  ALTER TABLE "articles" ADD COLUMN "featured_rank" numeric;
  ALTER TABLE "_articles_v" ADD COLUMN "version_focus_keyphrase" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_og_title" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_og_description" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_twitter_title" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_twitter_description" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_canonical_url" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_needs_approval" boolean DEFAULT false;
  ALTER TABLE "_articles_v" ADD COLUMN "version_hide_author" boolean DEFAULT false;
  ALTER TABLE "_articles_v" ADD COLUMN "version_featured_rank" numeric;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "banners_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "announcement_enabled" boolean DEFAULT false;
  ALTER TABLE "site_settings" ADD COLUMN "announcement_text" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "announcement_url" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "announcement_expires_at" timestamp(3) with time zone;
  ALTER TABLE "articles_rels" ADD CONSTRAINT "articles_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "articles_rels" ADD CONSTRAINT "articles_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_articles_v_rels" ADD CONSTRAINT "_articles_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_articles_v_rels" ADD CONSTRAINT "_articles_v_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_pages" ADD CONSTRAINT "banners_pages_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."banners"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_mobile_image_id_media_id_fk" FOREIGN KEY ("mobile_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "banners" ADD CONSTRAINT "banners_desktop_image_id_media_id_fk" FOREIGN KEY ("desktop_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."banners"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "banners_rels" ADD CONSTRAINT "banners_rels_categories_fk" FOREIGN KEY ("categories_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "articles_rels_order_idx" ON "articles_rels" USING btree ("order");
  CREATE INDEX "articles_rels_parent_idx" ON "articles_rels" USING btree ("parent_id");
  CREATE INDEX "articles_rels_path_idx" ON "articles_rels" USING btree ("path");
  CREATE INDEX "articles_rels_categories_id_idx" ON "articles_rels" USING btree ("categories_id");
  CREATE INDEX "_articles_v_rels_order_idx" ON "_articles_v_rels" USING btree ("order");
  CREATE INDEX "_articles_v_rels_parent_idx" ON "_articles_v_rels" USING btree ("parent_id");
  CREATE INDEX "_articles_v_rels_path_idx" ON "_articles_v_rels" USING btree ("path");
  CREATE INDEX "_articles_v_rels_categories_id_idx" ON "_articles_v_rels" USING btree ("categories_id");
  CREATE INDEX "banners_pages_order_idx" ON "banners_pages" USING btree ("order");
  CREATE INDEX "banners_pages_parent_idx" ON "banners_pages" USING btree ("parent_id");
  CREATE INDEX "banners_mobile_image_idx" ON "banners" USING btree ("mobile_image_id");
  CREATE INDEX "banners_desktop_image_idx" ON "banners" USING btree ("desktop_image_id");
  CREATE INDEX "banners_updated_at_idx" ON "banners" USING btree ("updated_at");
  CREATE INDEX "banners_created_at_idx" ON "banners" USING btree ("created_at");
  CREATE INDEX "banners_rels_order_idx" ON "banners_rels" USING btree ("order");
  CREATE INDEX "banners_rels_parent_idx" ON "banners_rels" USING btree ("parent_id");
  CREATE INDEX "banners_rels_path_idx" ON "banners_rels" USING btree ("path");
  CREATE INDEX "banners_rels_categories_id_idx" ON "banners_rels" USING btree ("categories_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_banners_fk" FOREIGN KEY ("banners_id") REFERENCES "public"."banners"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "articles_needs_approval_idx" ON "articles" USING btree ("needs_approval");
  CREATE INDEX "_articles_v_version_version_needs_approval_idx" ON "_articles_v" USING btree ("version_needs_approval");
  CREATE INDEX "payload_locked_documents_rels_banners_id_idx" ON "payload_locked_documents_rels" USING btree ("banners_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "articles_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_articles_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "banners_pages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "banners" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "banners_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "articles_rels" CASCADE;
  DROP TABLE "_articles_v_rels" CASCADE;
  DROP TABLE "banners_pages" CASCADE;
  DROP TABLE "banners" CASCADE;
  DROP TABLE "banners_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_banners_fk";
  
  DROP INDEX "articles_needs_approval_idx";
  DROP INDEX "_articles_v_version_version_needs_approval_idx";
  DROP INDEX "payload_locked_documents_rels_banners_id_idx";
  ALTER TABLE "articles" DROP COLUMN "focus_keyphrase";
  ALTER TABLE "articles" DROP COLUMN "og_title";
  ALTER TABLE "articles" DROP COLUMN "og_description";
  ALTER TABLE "articles" DROP COLUMN "twitter_title";
  ALTER TABLE "articles" DROP COLUMN "twitter_description";
  ALTER TABLE "articles" DROP COLUMN "canonical_url";
  ALTER TABLE "articles" DROP COLUMN "needs_approval";
  ALTER TABLE "articles" DROP COLUMN "hide_author";
  ALTER TABLE "articles" DROP COLUMN "featured_rank";
  ALTER TABLE "_articles_v" DROP COLUMN "version_focus_keyphrase";
  ALTER TABLE "_articles_v" DROP COLUMN "version_og_title";
  ALTER TABLE "_articles_v" DROP COLUMN "version_og_description";
  ALTER TABLE "_articles_v" DROP COLUMN "version_twitter_title";
  ALTER TABLE "_articles_v" DROP COLUMN "version_twitter_description";
  ALTER TABLE "_articles_v" DROP COLUMN "version_canonical_url";
  ALTER TABLE "_articles_v" DROP COLUMN "version_needs_approval";
  ALTER TABLE "_articles_v" DROP COLUMN "version_hide_author";
  ALTER TABLE "_articles_v" DROP COLUMN "version_featured_rank";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "banners_id";
  ALTER TABLE "site_settings" DROP COLUMN "announcement_enabled";
  ALTER TABLE "site_settings" DROP COLUMN "announcement_text";
  ALTER TABLE "site_settings" DROP COLUMN "announcement_url";
  ALTER TABLE "site_settings" DROP COLUMN "announcement_expires_at";
  DROP TYPE "public"."enum_banners_pages";
  DROP TYPE "public"."enum_banners_slot";`)
}
