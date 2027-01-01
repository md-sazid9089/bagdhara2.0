import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_orders_reservation_status" AS ENUM('HELD', 'TAKEN', 'EXPIRED', 'RETURNED');
  CREATE TYPE "public"."enum_orders_reconciliation" AS ENUM('NONE', 'PAID_NO_STOCK', 'PAID_AFTER_CANCEL', 'PAID_TWICE', 'RESOLVED');
  CREATE TYPE "public"."enum_order_emails_kind" AS ENUM('RECEIVED', 'CONFIRMED', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED');
  CREATE TYPE "public"."enum_order_emails_status" AS ENUM('QUEUED', 'SENDING', 'SENT', 'FAILED', 'SKIPPED');
  CREATE TYPE "public"."enum_audit_log_event" AS ENUM('MFA_ENABLED', 'MFA_REPLACED', 'MFA_DISABLED', 'MFA_RESET', 'MFA_LOCKED', 'RECOVERY_CODE_USED', 'RECOVERY_CODES_RENEWED', 'ACCOUNT_CREATED', 'ACCOUNT_DELETED', 'ROLE_CHANGED', 'PASSWORD_CHANGED', 'EMAIL_CHANGED');
  ALTER TYPE "public"."enum_inventory_movements_reason" ADD VALUE 'RESERVATION_EXPIRED' BEFORE 'CORRECTION';
  ALTER TYPE "public"."enum_inventory_movements_reason" ADD VALUE 'RESERVED_AGAIN' BEFORE 'CORRECTION';
  ALTER TYPE "public"."enum_orders_payment_status" ADD VALUE 'CANCELLED' BEFORE 'REFUNDED';
  ALTER TYPE "public"."enum_orders_payment_status" ADD VALUE 'EXPIRED' BEFORE 'REFUNDED';
  ALTER TYPE "public"."enum_payments_status" ADD VALUE 'CANCELLED' BEFORE 'REFUNDED';
  ALTER TYPE "public"."enum_payments_status" ADD VALUE 'EXPIRED' BEFORE 'REFUNDED';
  CREATE TABLE "order_emails" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"order_id" integer,
  	"kind" "enum_order_emails_kind" NOT NULL,
  	"status" "enum_order_emails_status" DEFAULT 'QUEUED' NOT NULL,
  	"attempts" numeric DEFAULT 0 NOT NULL,
  	"next_attempt_at" timestamp(3) with time zone,
  	"sent_at" timestamp(3) with time zone,
  	"problem" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "audit_log" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"event" "enum_audit_log_event" NOT NULL,
  	"account" varchar,
  	"actor" varchar,
  	"detail" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "mfa_credentials" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer,
  	"secret" varchar,
  	"pending_secret" varchar,
  	"enabled_at" timestamp(3) with time zone,
  	"recovery_codes" jsonb,
  	"last_step" numeric,
  	"failures" numeric DEFAULT 0,
  	"locked_until" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "mfa_sessions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"sid" varchar NOT NULL,
  	"user_id" integer,
  	"confirmed_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "content_changes" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "orders" ADD COLUMN "reservation_status" "enum_orders_reservation_status" DEFAULT 'TAKEN' NOT NULL;
  ALTER TABLE "orders" ADD COLUMN "reservation_expires_at" timestamp(3) with time zone;
  ALTER TABLE "orders" ADD COLUMN "reconciliation" "enum_orders_reconciliation" DEFAULT 'NONE' NOT NULL;
  ALTER TABLE "payments" ADD COLUMN "attempt" numeric DEFAULT 1 NOT NULL;
  ALTER TABLE "media" ADD COLUMN "original_filename" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "order_emails_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "audit_log_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "mfa_credentials_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "mfa_sessions_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "content_changes_id" integer;
  ALTER TABLE "order_emails" ADD CONSTRAINT "order_emails_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "mfa_credentials" ADD CONSTRAINT "mfa_credentials_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "mfa_sessions" ADD CONSTRAINT "mfa_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE UNIQUE INDEX "order_emails_key_idx" ON "order_emails" USING btree ("key");
  CREATE INDEX "order_emails_order_idx" ON "order_emails" USING btree ("order_id");
  CREATE INDEX "order_emails_status_idx" ON "order_emails" USING btree ("status");
  CREATE INDEX "order_emails_next_attempt_at_idx" ON "order_emails" USING btree ("next_attempt_at");
  CREATE INDEX "order_emails_updated_at_idx" ON "order_emails" USING btree ("updated_at");
  CREATE INDEX "order_emails_created_at_idx" ON "order_emails" USING btree ("created_at");
  CREATE INDEX "audit_log_event_idx" ON "audit_log" USING btree ("event");
  CREATE INDEX "audit_log_updated_at_idx" ON "audit_log" USING btree ("updated_at");
  CREATE INDEX "audit_log_created_at_idx" ON "audit_log" USING btree ("created_at");
  CREATE UNIQUE INDEX "mfa_credentials_user_idx" ON "mfa_credentials" USING btree ("user_id");
  CREATE INDEX "mfa_credentials_updated_at_idx" ON "mfa_credentials" USING btree ("updated_at");
  CREATE INDEX "mfa_credentials_created_at_idx" ON "mfa_credentials" USING btree ("created_at");
  CREATE UNIQUE INDEX "mfa_sessions_sid_idx" ON "mfa_sessions" USING btree ("sid");
  CREATE INDEX "mfa_sessions_user_idx" ON "mfa_sessions" USING btree ("user_id");
  CREATE INDEX "mfa_sessions_updated_at_idx" ON "mfa_sessions" USING btree ("updated_at");
  CREATE INDEX "mfa_sessions_created_at_idx" ON "mfa_sessions" USING btree ("created_at");
  CREATE INDEX "content_changes_updated_at_idx" ON "content_changes" USING btree ("updated_at");
  CREATE INDEX "content_changes_created_at_idx" ON "content_changes" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_order_emails_fk" FOREIGN KEY ("order_emails_id") REFERENCES "public"."order_emails"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_audit_log_fk" FOREIGN KEY ("audit_log_id") REFERENCES "public"."audit_log"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_mfa_credentials_fk" FOREIGN KEY ("mfa_credentials_id") REFERENCES "public"."mfa_credentials"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_mfa_sessions_fk" FOREIGN KEY ("mfa_sessions_id") REFERENCES "public"."mfa_sessions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_content_changes_fk" FOREIGN KEY ("content_changes_id") REFERENCES "public"."content_changes"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "orders_reservation_status_idx" ON "orders" USING btree ("reservation_status");
  CREATE INDEX "orders_reservation_expires_at_idx" ON "orders" USING btree ("reservation_expires_at");
  CREATE INDEX "orders_reconciliation_idx" ON "orders" USING btree ("reconciliation");
  CREATE INDEX "payload_locked_documents_rels_order_emails_id_idx" ON "payload_locked_documents_rels" USING btree ("order_emails_id");
  CREATE INDEX "payload_locked_documents_rels_audit_log_id_idx" ON "payload_locked_documents_rels" USING btree ("audit_log_id");
  CREATE INDEX "payload_locked_documents_rels_mfa_credentials_id_idx" ON "payload_locked_documents_rels" USING btree ("mfa_credentials_id");
  CREATE INDEX "payload_locked_documents_rels_mfa_sessions_id_idx" ON "payload_locked_documents_rels" USING btree ("mfa_sessions_id");
  CREATE INDEX "payload_locked_documents_rels_content_changes_id_idx" ON "payload_locked_documents_rels" USING btree ("content_changes_id");`)

  // Records from before this change.
  await db.execute(sql`
  UPDATE "media" SET "original_filename" = "filename";
  UPDATE "orders" SET "reservation_status" = 'RETURNED' WHERE "stock_released";
  -- Unpaid online orders get a full payment period from now on. Cash on delivery stays as it is.
  UPDATE "orders" SET "reservation_status" = 'HELD', "reservation_expires_at" = now() + interval '15 minutes'
    WHERE "payment_method" = 'SSLCOMMERZ' AND "status" = 'PENDING' AND "payment_status" <> 'PAID' AND NOT COALESCE("stock_released", false);
  -- Everyone signs in again once. Two-step sign-in must be set up by someone who knows the password, not by whoever holds an old session.
  DELETE FROM "users_sessions";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // The older version does not know these states, so they become the closest one it has.
  await db.execute(sql`
  UPDATE "orders" SET "payment_status" = 'FAILED' WHERE "payment_status"::text IN ('CANCELLED', 'EXPIRED');
  UPDATE "payments" SET "status" = 'FAILED' WHERE "status"::text IN ('CANCELLED', 'EXPIRED');
  UPDATE "inventory_movements" SET "reason" = 'ORDER_RELEASED' WHERE "reason"::text = 'RESERVATION_EXPIRED';
  UPDATE "inventory_movements" SET "reason" = 'ORDER' WHERE "reason"::text = 'RESERVED_AGAIN';`)
  await db.execute(sql`
   ALTER TABLE "order_emails" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "audit_log" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "mfa_credentials" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "mfa_sessions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "content_changes" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "order_emails" CASCADE;
  DROP TABLE "audit_log" CASCADE;
  DROP TABLE "mfa_credentials" CASCADE;
  DROP TABLE "mfa_sessions" CASCADE;
  DROP TABLE "content_changes" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_order_emails_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_audit_log_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_mfa_credentials_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_mfa_sessions_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_content_changes_fk";
  
  ALTER TABLE "inventory_movements" ALTER COLUMN "reason" SET DATA TYPE text;
  ALTER TABLE "inventory_movements" ALTER COLUMN "reason" SET DEFAULT 'RESTOCK'::text;
  DROP TYPE "public"."enum_inventory_movements_reason";
  CREATE TYPE "public"."enum_inventory_movements_reason" AS ENUM('INITIAL', 'RESTOCK', 'ORDER', 'ORDER_RELEASED', 'CORRECTION', 'DAMAGED');
  ALTER TABLE "inventory_movements" ALTER COLUMN "reason" SET DEFAULT 'RESTOCK'::"public"."enum_inventory_movements_reason";
  ALTER TABLE "inventory_movements" ALTER COLUMN "reason" SET DATA TYPE "public"."enum_inventory_movements_reason" USING "reason"::"public"."enum_inventory_movements_reason";
  ALTER TABLE "orders" ALTER COLUMN "payment_status" SET DATA TYPE text;
  ALTER TABLE "orders" ALTER COLUMN "payment_status" SET DEFAULT 'UNPAID'::text;
  DROP TYPE "public"."enum_orders_payment_status";
  CREATE TYPE "public"."enum_orders_payment_status" AS ENUM('UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED');
  ALTER TABLE "orders" ALTER COLUMN "payment_status" SET DEFAULT 'UNPAID'::"public"."enum_orders_payment_status";
  ALTER TABLE "orders" ALTER COLUMN "payment_status" SET DATA TYPE "public"."enum_orders_payment_status" USING "payment_status"::"public"."enum_orders_payment_status";
  ALTER TABLE "payments" ALTER COLUMN "status" SET DATA TYPE text;
  ALTER TABLE "payments" ALTER COLUMN "status" SET DEFAULT 'UNPAID'::text;
  DROP TYPE "public"."enum_payments_status";
  CREATE TYPE "public"."enum_payments_status" AS ENUM('UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED');
  ALTER TABLE "payments" ALTER COLUMN "status" SET DEFAULT 'UNPAID'::"public"."enum_payments_status";
  ALTER TABLE "payments" ALTER COLUMN "status" SET DATA TYPE "public"."enum_payments_status" USING "status"::"public"."enum_payments_status";
  DROP INDEX "orders_reservation_status_idx";
  DROP INDEX "orders_reservation_expires_at_idx";
  DROP INDEX "orders_reconciliation_idx";
  DROP INDEX "payload_locked_documents_rels_order_emails_id_idx";
  DROP INDEX "payload_locked_documents_rels_audit_log_id_idx";
  DROP INDEX "payload_locked_documents_rels_mfa_credentials_id_idx";
  DROP INDEX "payload_locked_documents_rels_mfa_sessions_id_idx";
  DROP INDEX "payload_locked_documents_rels_content_changes_id_idx";
  ALTER TABLE "orders" DROP COLUMN "reservation_status";
  ALTER TABLE "orders" DROP COLUMN "reservation_expires_at";
  ALTER TABLE "orders" DROP COLUMN "reconciliation";
  ALTER TABLE "payments" DROP COLUMN "attempt";
  ALTER TABLE "media" DROP COLUMN "original_filename";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "order_emails_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "audit_log_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "mfa_credentials_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "mfa_sessions_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "content_changes_id";
  DROP TYPE "public"."enum_orders_reservation_status";
  DROP TYPE "public"."enum_orders_reconciliation";
  DROP TYPE "public"."enum_order_emails_kind";
  DROP TYPE "public"."enum_order_emails_status";
  DROP TYPE "public"."enum_audit_log_event";`)
}
