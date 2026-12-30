ALTER TABLE "articles"
  ADD COLUMN "homepage_position" SMALLINT CHECK ("homepage_position" IN (1, 2)),
  ADD COLUMN "share_clicks" INTEGER NOT NULL DEFAULT 0;

WITH picks AS (
  SELECT id, row_number() OVER (ORDER BY featured_at DESC NULLS LAST, published_at DESC, short_id DESC) AS slot
  FROM articles
  WHERE status = 'PUBLISHED' AND published_at <= CURRENT_TIMESTAMP AND is_featured
    AND slug NOT LIKE 'demo-%' AND title NOT LIKE '%नमुना समाचार%'
  ORDER BY slot LIMIT 2
)
UPDATE articles SET homepage_position = picks.slot FROM picks WHERE articles.id = picks.id;

CREATE UNIQUE INDEX "published_homepage_position" ON "articles" ("homepage_position")
  WHERE status = 'PUBLISHED' AND homepage_position IS NOT NULL;
