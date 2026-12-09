-- Promo codes managed from the admin portal (Promotions page).
-- Usage is counted from customer_order.promo_code, so there is no usage column.

CREATE TABLE IF NOT EXISTS promo_code (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code        text        NOT NULL UNIQUE CHECK (code = upper(code) AND code ~ '^[A-Z0-9]{3,20}$'),
  type        text        NOT NULL CHECK (type IN ('percent', 'amount')),
  value       numeric(10, 2) NOT NULL CHECK (value > 0),
  min_spend   numeric(10, 2) CHECK (min_spend IS NULL OR min_spend >= 0),
  starts_on   date,
  expires_on  date,
  usage_limit integer     CHECK (usage_limit IS NULL OR usage_limit > 0),
  active      boolean     NOT NULL DEFAULT true,
  description text        NOT NULL DEFAULT '',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (type <> 'percent' OR value <= 100),
  CHECK (starts_on IS NULL OR expires_on IS NULL OR starts_on <= expires_on)
);

-- The two codes that used to live in src/lib/promotions.ts.
INSERT INTO promo_code (code, type, value, min_spend, expires_on, description) VALUES
  ('WELCOME10', 'percent', 10, NULL, NULL, '10% off your first order'),
  ('BIOME5', 'amount', 5, 40, '2027-01-31', 'S$5 off orders over S$40')
ON CONFLICT (code) DO NOTHING;
