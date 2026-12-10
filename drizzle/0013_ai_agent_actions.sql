CREATE TABLE IF NOT EXISTS "ai_action_drafts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
	"user_role" text NOT NULL,
	"action_type" text NOT NULL,
	"prompt" text NOT NULL,
	"preview_summary" text NOT NULL,
	"preview_payload" jsonb NOT NULL,
	"status" text DEFAULT 'pending_approval' NOT NULL,
	"execution_result" jsonb,
	"approved_by_user_id" uuid REFERENCES "users"("id") ON DELETE set null,
	"approved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "ai_action_drafts_user_status_idx"
  ON "ai_action_drafts" ("user_id", "status");

CREATE INDEX IF NOT EXISTS "ai_action_drafts_created_idx"
  ON "ai_action_drafts" ("created_at");

CREATE TABLE IF NOT EXISTS "ai_action_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"draft_id" uuid REFERENCES "ai_action_drafts"("id") ON DELETE set null,
	"actor_user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
	"action_type" text NOT NULL,
	"event" text NOT NULL,
	"detail" text NOT NULL,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "ai_action_logs_actor_created_idx"
  ON "ai_action_logs" ("actor_user_id", "created_at");

CREATE INDEX IF NOT EXISTS "ai_action_logs_draft_idx"
  ON "ai_action_logs" ("draft_id");
