-- Product certificates (Halal, lab reports…) that shoppers can ask to see.
-- Files live in the private "certificates/" folder of the S3 bucket; nothing there is public.
CREATE TABLE IF NOT EXISTS product_certificate (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id   bigint      NOT NULL REFERENCES product(id) ON DELETE CASCADE,
  title        text        NOT NULL,
  file_key     text        NOT NULL UNIQUE,
  file_name    text        NOT NULL,
  content_type text        NOT NULL,
  size_bytes   integer     NOT NULL,
  -- Optional: when the certificate itself runs out.
  valid_until  date,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS product_certificate_product_idx ON product_certificate (product_id, created_at);

-- A signed-in shopper asks to see a product's certificates; staff approve or decline.
CREATE TABLE IF NOT EXISTS certificate_request (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id   bigint      NOT NULL REFERENCES product(id) ON DELETE CASCADE,
  user_id      text        NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  status       text        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined')),
  -- Why the shopper wants it, e.g. "Halal check for my clinic".
  message      text        NOT NULL DEFAULT '',
  -- Shown to the shopper when a request is declined.
  reply        text        NOT NULL DEFAULT '',
  decided_by   text,
  decided_at   timestamptz,
  -- Approved shoppers can open the files until this time.
  access_until timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS certificate_request_status_idx ON certificate_request (status, created_at DESC);
CREATE INDEX IF NOT EXISTS certificate_request_user_idx ON certificate_request (user_id, product_id, created_at DESC);
-- One open request per shopper per product.
CREATE UNIQUE INDEX IF NOT EXISTS certificate_request_one_pending_idx ON certificate_request (product_id, user_id) WHERE status = 'pending';
