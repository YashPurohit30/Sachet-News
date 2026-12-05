import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_articles_fact_check_rating" AS ENUM('true', 'false', 'misleading', 'partly', 'unproven');
  CREATE TYPE "public"."enum__articles_v_version_fact_check_rating" AS ENUM('true', 'false', 'misleading', 'partly', 'unproven');
  CREATE TABLE "articles_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "_articles_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  ALTER TABLE "articles" ADD COLUMN "fact_check_claim" varchar;
  ALTER TABLE "articles" ADD COLUMN "fact_check_claimant" varchar;
  ALTER TABLE "articles" ADD COLUMN "fact_check_rating" "enum_articles_fact_check_rating";
  ALTER TABLE "articles" ADD COLUMN "title_en" varchar;
  ALTER TABLE "articles" ADD COLUMN "edited_by_id" integer;
  ALTER TABLE "_articles_v" ADD COLUMN "version_fact_check_claim" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_fact_check_claimant" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_fact_check_rating" "enum__articles_v_version_fact_check_rating";
  ALTER TABLE "_articles_v" ADD COLUMN "version_title_en" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_edited_by_id" integer;
  ALTER TABLE "articles_texts" ADD CONSTRAINT "articles_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_articles_v_texts" ADD CONSTRAINT "_articles_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_articles_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "articles_texts_order_parent" ON "articles_texts" USING btree ("order","parent_id");
  CREATE INDEX "_articles_v_texts_order_parent" ON "_articles_v_texts" USING btree ("order","parent_id");
  ALTER TABLE "articles" ADD CONSTRAINT "articles_edited_by_id_authors_id_fk" FOREIGN KEY ("edited_by_id") REFERENCES "public"."authors"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_edited_by_id_authors_id_fk" FOREIGN KEY ("version_edited_by_id") REFERENCES "public"."authors"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "articles_edited_by_idx" ON "articles" USING btree ("edited_by_id");
  CREATE INDEX "_articles_v_version_version_edited_by_idx" ON "_articles_v" USING btree ("version_edited_by_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "articles_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_articles_v_texts" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "articles_texts" CASCADE;
  DROP TABLE "_articles_v_texts" CASCADE;
  ALTER TABLE "articles" DROP CONSTRAINT "articles_edited_by_id_authors_id_fk";
  
  ALTER TABLE "_articles_v" DROP CONSTRAINT "_articles_v_version_edited_by_id_authors_id_fk";
  
  DROP INDEX "articles_edited_by_idx";
  DROP INDEX "_articles_v_version_version_edited_by_idx";
  ALTER TABLE "articles" DROP COLUMN "fact_check_claim";
  ALTER TABLE "articles" DROP COLUMN "fact_check_claimant";
  ALTER TABLE "articles" DROP COLUMN "fact_check_rating";
  ALTER TABLE "articles" DROP COLUMN "title_en";
  ALTER TABLE "articles" DROP COLUMN "edited_by_id";
  ALTER TABLE "_articles_v" DROP COLUMN "version_fact_check_claim";
  ALTER TABLE "_articles_v" DROP COLUMN "version_fact_check_claimant";
  ALTER TABLE "_articles_v" DROP COLUMN "version_fact_check_rating";
  ALTER TABLE "_articles_v" DROP COLUMN "version_title_en";
  ALTER TABLE "_articles_v" DROP COLUMN "version_edited_by_id";
  DROP TYPE "public"."enum_articles_fact_check_rating";
  DROP TYPE "public"."enum__articles_v_version_fact_check_rating";`)
}
