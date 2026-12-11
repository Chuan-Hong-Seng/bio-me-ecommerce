-- Popular searches: keywords the team picks to show under the store search bar.
CREATE TABLE IF NOT EXISTS search_keyword (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  keyword    text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  active     boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS search_keyword_lower_idx ON search_keyword (lower(keyword));

-- What shoppers type, counted per term (lowercased). No user or session data is kept.
CREATE TABLE IF NOT EXISTS search_term (
  term             text PRIMARY KEY,
  searches         integer NOT NULL DEFAULT 0,
  -- Searches that found no product: a sign we're missing a product or a word.
  zero_results     integer NOT NULL DEFAULT 0,
  last_results     integer NOT NULL DEFAULT 0,
  first_searched_at timestamptz NOT NULL DEFAULT now(),
  last_searched_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS search_term_searches_idx ON search_term (searches DESC);

-- Start with the keywords the store showed before this table existed.
INSERT INTO search_keyword (keyword, sort_order)
SELECT k, n FROM unnest(ARRAY['Biotin', 'Collagen', 'Sleep', 'Zinc', 'Vegan']) WITH ORDINALITY AS t(k, n)
WHERE NOT EXISTS (SELECT 1 FROM search_keyword);
