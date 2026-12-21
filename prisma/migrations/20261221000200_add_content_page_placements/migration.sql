ALTER TABLE "content_pages"
  ADD COLUMN "target_path" VARCHAR(255),
  ADD COLUMN "placement" VARCHAR(16),
  ADD COLUMN "sort_order" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "content_pages_target_path_placement_is_published_sort_ord_idx"
  ON "content_pages" ("target_path", "placement", "is_published", "sort_order");
