-- Delivery outside Singapore: the profile keeps the city and country next to the saved address.
-- Orders keep both inside the shipping JSON, so customer_order needs no change.
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS city text;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS country text;
