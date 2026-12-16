-- Choices offered on the product form: dietary badges, certifications and formats.
-- Products keep the chosen labels as text (product.dietary, product.certifications,
-- product.format); renaming or deleting an option here updates those products too.
CREATE TABLE IF NOT EXISTS product_option (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind       text NOT NULL CHECK (kind IN ('dietary', 'certification', 'format')),
  label      text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS product_option_kind_label_idx ON product_option (kind, lower(label));

-- The lists that used to be hard-coded in src/lib/catalog-data.ts.
INSERT INTO product_option (kind, label, sort_order)
SELECT 'dietary', label, n FROM unnest(ARRAY['Zero sugar', 'Vegan', 'Gelatin free', 'Gluten free']) WITH ORDINALITY AS t(label, n)
ON CONFLICT DO NOTHING;
INSERT INTO product_option (kind, label, sort_order)
SELECT 'certification', label, n
FROM unnest(ARRAY['cGMP certified', 'HACCP certified', 'Halal certified', 'Lab tested', 'USA formulation', 'FDA registered facility']) WITH ORDINALITY AS t(label, n)
ON CONFLICT DO NOTHING;
INSERT INTO product_option (kind, label, sort_order)
SELECT 'format', label, n FROM unnest(ARRAY['Gummies', 'Powder', 'Capsules', 'Tablets', 'Liquid']) WITH ORDINALITY AS t(label, n)
ON CONFLICT DO NOTHING;

-- Keep any value a product already uses, so nothing disappears from the form.
INSERT INTO product_option (kind, label, sort_order)
SELECT 'dietary', v, 100 FROM (SELECT DISTINCT unnest(dietary) AS v FROM product) d WHERE v <> ''
ON CONFLICT DO NOTHING;
INSERT INTO product_option (kind, label, sort_order)
SELECT 'certification', v, 100 FROM (SELECT DISTINCT unnest(certifications) AS v FROM product) c WHERE v <> ''
ON CONFLICT DO NOTHING;
INSERT INTO product_option (kind, label, sort_order)
SELECT 'format', format, 100 FROM (SELECT DISTINCT format FROM product) f WHERE format <> ''
ON CONFLICT DO NOTHING;
