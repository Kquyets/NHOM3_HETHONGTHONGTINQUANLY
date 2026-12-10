-- Migration 0011: Online rental applications with encrypted PII & one-click contract conversion
CREATE TABLE IF NOT EXISTS "rental_applications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "room_id" uuid NOT NULL REFERENCES "rooms"("id") ON DELETE CASCADE,
  "property_id" uuid NOT NULL REFERENCES "properties"("id") ON DELETE CASCADE,
  "user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "full_name" text NOT NULL,
  "phone" text NOT NULL,
  "email" text,
  "national_id_encrypted" text,
  "birth_date" date,
  "permanent_address" text,
  "desired_move_in_date" date NOT NULL,
  "desired_end_date" date,
  "occupants_count" integer NOT NULL DEFAULT 1,
  "notes" text,
  "qr_scanned" boolean NOT NULL DEFAULT false,
  "status" text NOT NULL DEFAULT 'pending',
  "reviewed_by_user_id" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "reviewed_at" timestamptz,
  "rejection_reason" text,
  "converted_contract_id" uuid REFERENCES "contracts"("id") ON DELETE SET NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "rental_applications_property_status_idx"
  ON "rental_applications" ("property_id", "status");

CREATE INDEX IF NOT EXISTS "rental_applications_room_id_idx"
  ON "rental_applications" ("room_id");
