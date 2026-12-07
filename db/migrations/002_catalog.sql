-- Catalogue managed from the admin portal: categories and products.
-- The storefront still reads src/lib/products.ts until it is switched over.

CREATE TABLE IF NOT EXISTS category (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug        text        NOT NULL UNIQUE,
  name        text        NOT NULL,
  description text        NOT NULL DEFAULT '',
  sort_order  integer     NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS product (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug           text        NOT NULL UNIQUE,
  name           text        NOT NULL,
  -- A category with products cannot be deleted; move the products first.
  category_id    bigint      REFERENCES category(id) ON DELETE RESTRICT,
  tagline        text        NOT NULL DEFAULT '',
  description    text        NOT NULL DEFAULT '',
  format         text        NOT NULL DEFAULT '',
  size           text        NOT NULL DEFAULT '',
  flavour        text        NOT NULL DEFAULT '',
  -- SGD; null until the price is set ("Price coming soon").
  price          numeric(10, 2) CHECK (price IS NULL OR price >= 0),
  status         text        NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active')),
  in_stock       boolean     NOT NULL DEFAULT true,
  -- Image URLs in display order; the first is the main image.
  images         jsonb       NOT NULL DEFAULT '[]',
  -- [{ "title": "...", "text": "..." }]
  highlights     jsonb       NOT NULL DEFAULT '[]',
  how_to_use     text        NOT NULL DEFAULT '',
  dietary        text[]      NOT NULL DEFAULT '{}',
  certifications text[]      NOT NULL DEFAULT '{}',
  contains       text        NOT NULL DEFAULT '',
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS product_category_idx ON product (category_id);
