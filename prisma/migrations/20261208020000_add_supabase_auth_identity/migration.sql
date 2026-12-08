ALTER TABLE "users" ADD COLUMN "supabase_user_id" VARCHAR(255);

CREATE UNIQUE INDEX "users_supabase_user_id_key" ON "users"("supabase_user_id");
