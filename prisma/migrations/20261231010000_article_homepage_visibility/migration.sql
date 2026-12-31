ALTER TABLE "articles" ADD COLUMN "show_on_homepage" BOOLEAN NOT NULL DEFAULT false;

-- Preserve existing publications and explicit editorial placements.
UPDATE "articles" SET "show_on_homepage" = true
WHERE "status" = 'PUBLISHED' OR "homepage_position" IS NOT NULL;
