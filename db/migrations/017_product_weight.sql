-- Packed weight of one unit, in grams, including the bottle or tub.
-- Overseas delivery uses this to pick the SingPost weight band. 0 means estimate from the size text.
ALTER TABLE product ADD COLUMN IF NOT EXISTS weight_grams integer NOT NULL DEFAULT 0
  CHECK (weight_grams >= 0 AND weight_grams <= 5000);

UPDATE product SET weight_grams = 380
 WHERE slug = 'marine-collagen-powder' AND weight_grams = 0;

UPDATE product SET weight_grams = 220
 WHERE format ILIKE 'gummies' AND weight_grams = 0;
