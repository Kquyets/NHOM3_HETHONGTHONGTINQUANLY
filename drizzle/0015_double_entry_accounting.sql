CREATE TABLE IF NOT EXISTS "ledger_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
	"property_id" uuid REFERENCES "properties"("id") ON DELETE set null,
	"entry_date" timestamp with time zone DEFAULT now() NOT NULL,
	"entry_type" text NOT NULL,
	"reference_id" text,
	"description" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "ledger_entries_owner_date_idx"
  ON "ledger_entries" ("owner_id", "entry_date");

CREATE INDEX IF NOT EXISTS "ledger_entries_reference_idx"
  ON "ledger_entries" ("entry_type", "reference_id");

CREATE TABLE IF NOT EXISTS "ledger_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entry_id" uuid NOT NULL REFERENCES "ledger_entries"("id") ON DELETE cascade,
	"account_code" text NOT NULL,
	"account_name" text NOT NULL,
	"debit" integer DEFAULT 0 NOT NULL,
	"credit" integer DEFAULT 0 NOT NULL,
	"tenant_id" uuid REFERENCES "tenants"("id") ON DELETE set null,
	CONSTRAINT "ledger_lines_amounts_valid" CHECK ("debit" >= 0 AND "credit" >= 0 AND ("debit" > 0 OR "credit" > 0))
);

CREATE INDEX IF NOT EXISTS "ledger_lines_entry_idx"
  ON "ledger_lines" ("entry_id");

CREATE INDEX IF NOT EXISTS "ledger_lines_account_idx"
  ON "ledger_lines" ("account_code");

CREATE TABLE IF NOT EXISTS "bank_webhook_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"transaction_ref" text NOT NULL,
	"transfer_amount" integer NOT NULL,
	"transfer_content" text NOT NULL,
	"matched_invoice_id" uuid REFERENCES "invoices"("id") ON DELETE set null,
	"status" text NOT NULL,
	"raw_payload" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bank_webhook_logs_provider_ref_unique" UNIQUE("provider", "transaction_ref")
);
