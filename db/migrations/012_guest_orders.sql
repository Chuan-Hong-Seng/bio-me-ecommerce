-- Guest checkout: an order belongs to an account, or to a guest email.
-- Guests see their order through a link carrying guest_token (random, unguessable).
ALTER TABLE customer_order ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE customer_order
  ADD COLUMN IF NOT EXISTS guest_email text,
  ADD COLUMN IF NOT EXISTS guest_token text UNIQUE;
ALTER TABLE customer_order DROP CONSTRAINT IF EXISTS customer_order_owner_check;
ALTER TABLE customer_order ADD CONSTRAINT customer_order_owner_check CHECK (user_id IS NOT NULL OR guest_email IS NOT NULL);
CREATE INDEX IF NOT EXISTS customer_order_guest_email_idx ON customer_order (lower(guest_email)) WHERE guest_email IS NOT NULL;
