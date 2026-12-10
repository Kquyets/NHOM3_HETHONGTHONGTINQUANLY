-- Migration 0012: Notification channel preferences and automated debt/expiry reminder logs
CREATE TABLE IF NOT EXISTS "notification_preferences" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "email_enabled" boolean NOT NULL DEFAULT true,
  "zalo_enabled" boolean NOT NULL DEFAULT false,
  "in_app_enabled" boolean NOT NULL DEFAULT true,
  "zalo_phone" text,
  "overdue_days_threshold" integer NOT NULL DEFAULT 3,
  "contract_expiry_days_threshold" integer NOT NULL DEFAULT 30,
  "updated_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "notification_preferences_user_id_unique" UNIQUE ("user_id")
);

CREATE TABLE IF NOT EXISTS "reminder_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "owner_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "recipient_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "recipient_contact" text NOT NULL,
  "reminder_type" text NOT NULL,
  "channel" text NOT NULL,
  "target_id" uuid NOT NULL,
  "status" text NOT NULL,
  "message_preview" text NOT NULL,
  "error_message" text,
  "sent_at" timestamptz,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "reminder_logs_owner_created_idx"
  ON "reminder_logs" ("owner_id", "created_at");

CREATE INDEX IF NOT EXISTS "reminder_logs_target_type_idx"
  ON "reminder_logs" ("target_id", "reminder_type");
