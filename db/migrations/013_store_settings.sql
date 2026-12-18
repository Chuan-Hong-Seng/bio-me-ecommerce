-- Store-wide settings staff can change in Admin → Delivery, one JSON value per key.
CREATE TABLE IF NOT EXISTS store_setting (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- The flat S$4 fee the store launched with; no free-delivery threshold.
INSERT INTO store_setting (key, value) VALUES ('delivery', '{"fee": 4, "freeOver": null}') ON CONFLICT (key) DO NOTHING;
