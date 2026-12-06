import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE text;
  UPDATE "users" SET "role" = 'editor' WHERE "role" = 'reporter';
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'admin'::text;
  DROP TYPE "public"."enum_users_role";
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'editor');
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'admin'::"public"."enum_users_role";
  ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE "public"."enum_users_role" USING "role"::"public"."enum_users_role";
  DROP INDEX "articles_needs_approval_idx";
  DROP INDEX "_articles_v_version_version_needs_approval_idx";
  ALTER TABLE "articles" DROP COLUMN "needs_approval";
  ALTER TABLE "_articles_v" DROP COLUMN "version_needs_approval";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_users_role" ADD VALUE 'reporter';
  ALTER TABLE "articles" ADD COLUMN "needs_approval" boolean DEFAULT false;
  ALTER TABLE "_articles_v" ADD COLUMN "version_needs_approval" boolean DEFAULT false;
  CREATE INDEX "articles_needs_approval_idx" ON "articles" USING btree ("needs_approval");
  CREATE INDEX "_articles_v_version_version_needs_approval_idx" ON "_articles_v" USING btree ("version_needs_approval");`)
}
