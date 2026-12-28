BEGIN;
ALTER TABLE "articles" ADD COLUMN "short_id" SERIAL NOT NULL;
CREATE UNIQUE INDEX "articles_short_id_key" ON "articles" ("short_id");
COMMIT;
