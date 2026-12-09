-- Order handling in the admin portal: payment tracking, a staff note and an activity timeline.

ALTER TABLE customer_order
  ADD COLUMN IF NOT EXISTS payment_status    text        NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'refunded')),
  ADD COLUMN IF NOT EXISTS paid_at           timestamptz,
  ADD COLUMN IF NOT EXISTS payment_reference text        NOT NULL DEFAULT '',
  -- Receipt the shopper uploads for QR / bank transfer (stored in S3 once uploads are connected).
  ADD COLUMN IF NOT EXISTS payment_proof_url text,
  ADD COLUMN IF NOT EXISTS admin_note        text        NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS updated_at        timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS customer_order_created_idx ON customer_order (created_at DESC);
CREATE INDEX IF NOT EXISTS customer_order_status_idx ON customer_order (status);

-- Orders that were already confirmed or further along were paid (or collected) before this column existed.
UPDATE customer_order SET payment_status = 'paid', paid_at = created_at
 WHERE status IN ('confirmed', 'shipped', 'delivered') AND payment_status = 'unpaid';

CREATE TABLE IF NOT EXISTS order_event (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id    bigint      NOT NULL REFERENCES customer_order(id) ON DELETE CASCADE,
  -- placed | status | payment | note
  kind        text        NOT NULL,
  message     text        NOT NULL,
  actor_name  text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS order_event_order_idx ON order_event (order_id, created_at);

-- Every existing order gets its "placed" entry so the timeline starts somewhere.
INSERT INTO order_event (order_id, kind, message, created_at)
SELECT o.id, 'placed', 'Order placed', o.created_at
  FROM customer_order o
 WHERE NOT EXISTS (SELECT 1 FROM order_event e WHERE e.order_id = o.id AND e.kind = 'placed');
