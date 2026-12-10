-- Migration 0008: Electronic contract signing, OTP verification, and SHA-256 content integrity tracking
ALTER TABLE "contracts"
  ADD COLUMN IF NOT EXISTS "version" integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "content_hash" text,
  ADD COLUMN IF NOT EXISTS "last_signed_at" timestamptz;

CREATE TABLE IF NOT EXISTS "contract_signatures" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "contract_id" uuid NOT NULL REFERENCES "contracts"("id") ON DELETE CASCADE,
  "contract_version" integer NOT NULL DEFAULT 1,
  "signer_role" text NOT NULL,
  "signer_user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
  "signer_name" text NOT NULL,
  "signer_contact" text NOT NULL,
  "otp_channel" text NOT NULL DEFAULT 'email',
  "signature_data_url" text NOT NULL,
  "contract_hash" text NOT NULL,
  "otp_verified" boolean NOT NULL DEFAULT true,
  "ip_address" text NOT NULL,
  "user_agent" text,
  "signed_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "contract_signatures_contract_role_version_unique" UNIQUE ("contract_id", "signer_role", "contract_version")
);

CREATE INDEX IF NOT EXISTS "contract_signatures_contract_id_idx"
  ON "contract_signatures" ("contract_id");

CREATE TABLE IF NOT EXISTS "contract_signing_otps" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "contract_id" uuid NOT NULL REFERENCES "contracts"("id") ON DELETE CASCADE,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "signer_role" text NOT NULL,
  "channel" text NOT NULL,
  "destination" text NOT NULL,
  "otp_hash" text NOT NULL,
  "attempts" integer NOT NULL DEFAULT 0,
  "expires_at" timestamptz NOT NULL,
  "consumed_at" timestamptz,
  "ip_address" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "contract_signing_otps_lookup_idx"
  ON "contract_signing_otps" ("contract_id", "user_id", "signer_role");
