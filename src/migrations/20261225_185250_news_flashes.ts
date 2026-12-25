import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "news_flashes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"headline" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "site_settings" ALTER COLUMN "site_name" SET DEFAULT 'Sachet Today';
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "news_flashes_id" integer;
  CREATE INDEX "news_flashes_updated_at_idx" ON "news_flashes" USING btree ("updated_at");
  CREATE INDEX "news_flashes_created_at_idx" ON "news_flashes" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_news_flashes_fk" FOREIGN KEY ("news_flashes_id") REFERENCES "public"."news_flashes"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_news_flashes_id_idx" ON "payload_locked_documents_rels" USING btree ("news_flashes_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_news_flashes_fk";
  DROP INDEX IF EXISTS "payload_locked_documents_rels_news_flashes_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN IF EXISTS "news_flashes_id";
  DROP TABLE IF EXISTS "news_flashes" CASCADE;
  ALTER TABLE "site_settings" ALTER COLUMN "site_name" SET DEFAULT 'Sachet News';`)
}
