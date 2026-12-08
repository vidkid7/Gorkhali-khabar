# MySQL to Supabase PostgreSQL migration

The application now expects PostgreSQL. Changing the connection URL alone does not copy the existing MySQL data. Keep the MySQL source available until the Supabase copy has been rehearsed, checked, and accepted.

## 1. Create and secure the Supabase project

Create a Supabase project and a dedicated login role for Prisma. Keep its credentials server-side and out of Git. Do not grant it `CREATEDB`, `CREATEROLE`, or `BYPASSRLS`.

For a fresh application schema, run this from the Supabase SQL Editor as the project database owner, replacing the password with a generated secret:

```sql
create role gorkhali_khabar_app login password 'replace-with-a-generated-secret';
grant connect on database postgres to gorkhali_khabar_app;
create schema gorkhali_demo authorization postgres;
grant usage, create on schema gorkhali_demo to gorkhali_khabar_app;
```

If `gorkhali_demo` already exists, skip `CREATE SCHEMA` and grant `USAGE, CREATE` on the existing schema. In the Supabase Connect dialog, copy the pooler host and use `<role>.<project-ref>` as the shared-pooler username. Do not guess the pooler host or its index.

For Prisma, use the shared transaction pooler on port `6543` for `DATABASE_URL` and the shared session pooler on port `5432` for `DIRECT_URL`. Add `pgbouncer=true` to `DATABASE_URL`, and add `schema=gorkhali_demo` to both URLs. URL-encode special characters in passwords. If the deployment network supports the direct IPv6 endpoint and you prefer it for migrations, use the copied direct connection string for `DIRECT_URL` instead.

Run `npx prisma validate` and `npx prisma generate` after setting both variables. Set `schema=gorkhali_demo` on both URLs for the isolated demo schema. Supabase Auth uses `NEXT_PUBLIC_SUPABASE_URL` and a publishable key; staff roles continue to live in the private Prisma `users` table. Set Cloudinary cloud name, API key, and API secret for image and video uploads.

For a fresh database, run `npm run db:migrate` as the role that will own the app tables, then run `npm run db:bootstrap` to add missing site defaults and optionally create the first administrator. If the project already has imported app tables, the migration role must own those tables or be able to act as their owner to change row level security.

## 2. Back up and rehearse

Take a MySQL backup and prove that it restores. Create a separate Supabase staging project and migrate the restored copy first. Freeze writes during the final production copy or plan a verified incremental catch-up so no new rows are lost during cutover.

Supabase documents a MySQL transfer using `pgloader`. Use the Session pooler for the Supabase destination. Review how MySQL types, indexes, collations, and constraints map to PostgreSQL before using the imported database with the app.

## 3. Reconcile the imported schema with Prisma

The checked-in `20261208000000_initial_supabase_postgresql` migration creates a new empty schema. **Do not run it over tables already created by `pgloader`.** Compare the imported schema against the app model:

```bash
npx prisma migrate diff \
  --from-url "$DIRECT_URL" \
  --to-schema-datamodel prisma/schema.prisma \
  --script
```

Review all differences, including table and column names, native types, defaults, indexes, and unique constraints. Reconcile mismatches with a reviewed forward migration. Mark the baseline as applied only if the imported schema exactly matches it:

The PostgreSQL baseline uses native foreign-key constraints. Before applying it to imported data, verify that every referenced row exists; orphan records must be reconciled deliberately rather than bypassing constraints.

```bash
npx prisma migrate resolve --applied 20261208000000_initial_supabase_postgresql
```

Do not use `prisma migrate reset` or `prisma db push --accept-data-loss` on a database with content.

## 4. Validate the data before cutover

Compare row counts for every table, inspect foreign-key-like relationships for orphan rows, and spot-check users, articles, comments, categories, settings, newsletter subscriptions, and finance/calendar data. Test login with existing password hashes and test case-insensitive search. Database migration does not copy files from local `public/uploads`; copy those separately or confirm Cloudinary already contains them.

Keep the old MySQL database read-only until the migrated app passes authenticated admin CRUD and public content checks on staging. During production cutover, configure the Supabase URLs and application secrets in the private deployment environment, run `npx prisma migrate deploy` only for unapplied reviewed migrations, then verify the `/api/v1/status` health endpoint and admin workflows.

## References

- [Supabase: Connect to Postgres with Prisma](https://supabase.com/docs/guides/database/prisma)
- [Supabase: Migrate from MySQL](https://supabase.com/kb/guides/migrate-from-mysql)
