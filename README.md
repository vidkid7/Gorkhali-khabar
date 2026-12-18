# Gorkhali Khabar

Gorkhali Khabar is a Nepali and English news portal built as one Next.js application. It serves the public site, staff dashboard, and versioned JSON API from the same Node.js server.

## Stack

| Area | Technology |
|---|---|
| App and API | Next.js 16, React 19, TypeScript |
| Authentication | Supabase Auth with server-verified sessions and database-backed roles |
| Database | Supabase PostgreSQL, Prisma |
| Cache | Redis 7 (optional at runtime) |
| Email | SMTP |
| Media | Cloudinary image and video uploads |
| Deployment | Vercel frontend, Render API, Supabase PostgreSQL/Auth, Cloudinary media |

## Repository map

- `src/app/` — public pages, staff dashboard, and API route handlers.
- `src/components/` — public, admin, and shared UI.
- `src/lib/` — Prisma, Supabase Auth helpers, API helpers, validation, email, and storage.
- `prisma/schema.prisma` — PostgreSQL data model.
- `prisma/migrations/` — versioned schema migrations.
- `scripts/` — deployment and maintenance commands.

## Local setup

Requirements: Node.js 22, npm, a Supabase project for Auth, Cloudinary credentials for media uploads, and either local PostgreSQL or Supabase PostgreSQL. Docker is optional for local Redis and Mailpit.

1. Copy `.env.example` to `.env`. Set both database URLs, `NEXT_PUBLIC_SUPABASE_URL`, and a Supabase publishable key. Add `schema=gorkhali_demo` to both database URLs for the demo schema. URL-encode special characters in database passwords.
2. Set `STORAGE_PROVIDER=cloudinary` and add the Cloudinary cloud name, API key, and API secret in the private `.env`. Never expose the API secret to the browser.
3. Install dependencies and start the optional local services:

   ```bash
   npm ci
   docker compose up -d redis mailpit
   npx prisma migrate deploy
   ```

4. Run `npm run db:bootstrap` to add missing categories, settings, and quick links. Set `BOOTSTRAP_ADMIN_EMAIL` before bootstrap if you need an initial admin profile. The person using that email must then sign up or sign in through Supabase Auth so the verified identity links to the ADMIN role. For a fresh demo database, run `npm run db:seed` to add sample content.
5. Start the application with `npm run dev` and open `http://localhost:3000`. The Mailpit inbox is available at `http://localhost:8025`.

For the containerized app with Supabase, Cloudinary, Redis, and Mailpit, set the database URLs, Supabase Auth public settings, and Cloudinary credentials in `.env`, then run:

```bash
docker compose up --build
```

The app is served on port 3000. Supabase hosts PostgreSQL and Auth; Cloudinary stores uploaded images and videos. Redis and Mailpit use persistent named volumes. The Mailpit web interface binds to localhost only.

## Supabase demo preview

Set both connection URLs to the same Supabase project and add `schema=gorkhali_demo` to each URL. Have the project owner create `gorkhali_demo` and grant the app role `USAGE` and `CREATE` on that schema; the app role does not need database-level `CREATE`. Run `npm run db:seed` in development mode, then restart Next.js. The preview labels sample content and simulated market data. To create a staff account, bootstrap the matching email into the ADMIN role, then verify that email through Supabase Auth. Demo seed users have no passwords.

## Database adoption and deployment

The app connects to Supabase PostgreSQL through Prisma. It does not run schema changes automatically at startup. Supabase Auth verifies cookie sessions with `getClaims()`. Application roles come from the server-side `users` table; user-editable Auth metadata never grants privileges. Cloudinary stores uploaded images and videos under the `gorkhali-khabar` folder.

For an empty Supabase database, run `npm run db:migrate` and then `npm run db:bootstrap`. To create the first administrator, set `BOOTSTRAP_ADMIN_EMAIL` in the private `.env` before running bootstrap, then register or sign in through Supabase Auth with that verified email. Bootstrap preserves existing accounts and settings and does not publish sample content.

To preserve the existing MySQL data, follow [the MySQL-to-Supabase migration guide](docs/migration/supabase-adoption.md) and rehearse the conversion against a restored copy before cutover. Do not run the initial migration over tables already created by an import.

Before adopting an existing Supabase database, review its SQL diff against `prisma/schema.prisma`:

```bash
npx prisma migrate diff --from-url "$DIRECT_URL" --to-schema-datamodel prisma/schema.prisma --script
```

Do not run `prisma migrate reset` or `prisma db push --accept-data-loss` against a database containing content. Configure the Supabase Auth Site URL and allow `${NEXT_PUBLIC_SITE_URL}/auth/callback` as a redirect URL. Enable the Google provider in Supabase Auth before setting `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`.

For recovery emails that work across browsers and remain usable when a mail scanner opens the link, set the link in the Supabase **Reset password** template to `{{ .SiteURL }}/auth/recover#token_hash={{ .TokenHash }}`. The site's confirmation page verifies the token only when the user clicks Continue. The existing Supabase confirmation link can also be copied unopened into `/auth/recover`.

The database migrations enable row level security on the app's tables and remove direct access for Supabase's browser roles. Prisma uses the private server connection. The cPanel deployment scripts build and start the same Next.js app. Configure both database URLs, Supabase Auth URL and publishable key, site URL, SMTP, Cloudinary cloud name/key/secret, and optional provider settings in the private app environment before deploying.

## Vercel frontend and Render API

The Vercel deployment serves the Next.js site and proxies `/api/*` to the Render web service using `RENDER_API_ORIGIN`. Render runs the same Next.js build in API-only mode (`API_ONLY=true`) and checks readiness at `/api/v1/status`. Keep `NEXT_PUBLIC_API_URL` unset on Vercel so browser requests stay same-origin and carry the Supabase session cookie through the Vercel rewrite.

Set `DATABASE_URL`, `DIRECT_URL`, Supabase URL and publishable key on both services: some server-rendered pages and the admin layout still use Prisma directly on Vercel. Set `RENDER_API_ORIGIN` and `NEXT_INTERNAL_URL` to the Render service origin on Vercel, and set `NEXT_PUBLIC_SITE_URL` and `AUTH_URL` to the Vercel site URL on both services. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, and `STORAGE_PROVIDER=cloudinary` on Render. Use the same `ADMIN_SECRET_PATH` on both deployments. The Render Blueprint in `render.yaml` lists runtime values that must be entered privately in Render; never commit credentials.

The current local `.env` must contain real database URLs and Cloudinary API credentials before either production service can pass its data and upload checks. After configuring Vercel and Render, run Prisma migrations and seed only the dedicated `gorkhali_demo` schema before verifying the production site and staff routes.

## Useful commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start local Next.js development server |
| `npm run build` | Build the production app |
| `npm start` | Start the built app |
| `npm run lint` | Run ESLint |
| `npm test` | Run the Vitest suite |
| `npx prisma migrate deploy` | Apply reviewed production migrations |
| `npm run db:bootstrap` | Add missing site defaults and optionally create an administrator |
| `npm run db:seed` | Add sample data to local PostgreSQL or the dedicated Supabase demo schema |
| `npm run db:studio` | Open Prisma Studio |
