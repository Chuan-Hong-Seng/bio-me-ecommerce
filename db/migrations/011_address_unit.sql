-- Unit number (#05-67) kept apart from the street address: most Singapore homes are flats,
-- and couriers can't deliver without it. Landed homes leave it empty.
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "unit" text;
