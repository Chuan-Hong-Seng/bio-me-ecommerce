-- Store tables that belong to a customer account.
-- Better Auth creates its own tables ("user", "session", "account", "verification").

CREATE TABLE IF NOT EXISTS wishlist_item (
  user_id     text        NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  product_slug text       NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_slug)
);

CREATE TABLE IF NOT EXISTS customer_order (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_number   text        NOT NULL UNIQUE,
  user_id        text        NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  status         text        NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  payment_method text        NOT NULL,
  promo_code     text,
  subtotal       numeric(10, 2) NOT NULL,
  discount       numeric(10, 2) NOT NULL DEFAULT 0,
  delivery_fee   numeric(10, 2) NOT NULL DEFAULT 0,
  total          numeric(10, 2) NOT NULL,
  currency       text        NOT NULL DEFAULT 'SGD',
  shipping       jsonb       NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS customer_order_user_idx ON customer_order (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS customer_order_item (
  order_id     bigint      NOT NULL REFERENCES customer_order(id) ON DELETE CASCADE,
  product_slug text        NOT NULL,
  name         text        NOT NULL,
  quantity     integer     NOT NULL CHECK (quantity > 0),
  unit_price   numeric(10, 2) NOT NULL,
  PRIMARY KEY (order_id, product_slug)
);
