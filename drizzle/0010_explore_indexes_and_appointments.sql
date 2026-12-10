-- Migration 0010: Explore SQL sort/price indexes & viewing appointments
CREATE INDEX IF NOT EXISTS "rooms_public_rent_idx"
  ON "rooms" ("is_public_listed", "monthly_rent");

CREATE INDEX IF NOT EXISTS "rooms_public_created_idx"
  ON "rooms" ("is_public_listed", "created_at");

CREATE TABLE IF NOT EXISTS "viewing_appointments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "room_id" uuid NOT NULL REFERENCES "rooms"("id") ON DELETE CASCADE,
  "property_id" uuid NOT NULL REFERENCES "properties"("id") ON DELETE CASCADE,
  "applicant_name" text NOT NULL,
  "applicant_phone" text NOT NULL,
  "applicant_email" text,
  "preferred_date" timestamptz NOT NULL,
  "notes" text,
  "status" text NOT NULL DEFAULT 'pending',
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "viewing_appointments_room_id_idx"
  ON "viewing_appointments" ("room_id");

CREATE INDEX IF NOT EXISTS "viewing_appointments_property_id_idx"
  ON "viewing_appointments" ("property_id");
