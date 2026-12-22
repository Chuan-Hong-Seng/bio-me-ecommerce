-- Per-product sale prices, set on the admin product form.
ALTER TABLE product
  ADD COLUMN IF NOT EXISTS sale_percent integer CHECK (sale_percent IS NULL OR (sale_percent >= 1 AND sale_percent <= 90)),
  ADD COLUMN IF NOT EXISTS sale_label text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS sale_ends_on date;
