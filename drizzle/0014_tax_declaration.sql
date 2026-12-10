CREATE TABLE IF NOT EXISTS "tax_configs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
	"tax_year" integer NOT NULL,
	"annual_threshold_vnd" integer DEFAULT 500000000 NOT NULL,
	"vat_rate_percent" numeric(5, 2) DEFAULT '5.00' NOT NULL,
	"pit_rate_percent" numeric(5, 2) DEFAULT '5.00' NOT NULL,
	"warning_ratio_percent" integer DEFAULT 85 NOT NULL,
	"declaration_form_code" text DEFAULT '01/BĐS' NOT NULL,
	"policy_note" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tax_configs_owner_year_unique" UNIQUE("owner_id", "tax_year")
);
