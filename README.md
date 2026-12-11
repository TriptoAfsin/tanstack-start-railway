<p align="center">
  <a href="https://tanstack.com/start/latest">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/brand/tanstack-emblem-white.svg">
      <img src="assets/brand/tanstack-emblem-black.svg" alt="TanStack Start" height="88">
    </picture>
  </a>
</p>

<h1 align="center">TanStack Start on Railway</h1>

<p align="center">
  <a href="#deploy-on-railway"><img src="https://railway.com/button.svg" alt="Deploy on Railway" height="32"></a>
</p>

<p align="center">
  <a href="https://github.com/TriptoAfsin/tanstack-start-railway/releases/latest"><img src="https://img.shields.io/github/v/release/TriptoAfsin/tanstack-start-railway?label=release" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/TriptoAfsin/tanstack-start-railway" alt="MIT licence"></a>
  <a href="https://tanstack.com/start/latest"><img src="https://img.shields.io/badge/built%20with-TanStack%20Start-111" alt="Built with TanStack Start"></a>
</p>

A production-ready TanStack Start app for Railway: Postgres with Drizzle, email and password sign-in with Better
Auth, a first-admin setup page, migrations that run before each deploy, a health check, and light and dark themes
you rebrand from one tokens file. The worked example is **Ledger**, a small CRM (dashboard, contacts, companies,
deals) with loading skeletons, empty states and error states on every screen.

![Ledger CRM](public/og.png)

## What's inside

| Part | Choice |
|---|---|
| Framework | TanStack Start (React 19, Vite 8, Nitro), Node 24 |
| Database | Postgres + Drizzle ORM; SQL migrations in `drizzle/` |
| Auth | Better Auth (email and password) through its Drizzle adapter, with the admin plugin |
| Data loading | Server functions + TanStack Query; loaders prefetch, components read with `useSuspenseQuery` |
| UI | Tailwind CSS v4, shadcn-compatible tokens, lucide icons, light and dark |
| Railway | Postgres on the private network, pre-deploy migrations, `/api/health` health check |

## Deploy on Railway

The template creates two services: **Postgres** and **web**. It sets:

| Variable | Value |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (private network) |
| `BETTER_AUTH_SECRET` | `${{secret(32)}}`, generated once |
| `BETTER_AUTH_URL` | `https://${{RAILWAY_PUBLIC_DOMAIN}}` |
| `SEED_SAMPLE_DATA` | `true`: four companies, six contacts and their deals on an empty database |

Each deploy runs `node scripts/migrate.mjs` first. It waits for Postgres, applies the migrations and, on an empty
database, adds the sample data. If it fails, the deploy stops and the running version keeps serving. A deploy only
gets traffic once `/api/health` answers 200, which needs a working database connection.

After the first deploy, open the app. With no users yet it sends you to `/setup`: create the first admin there.
That page then closes for good, and sign-up stays off. Admins add people from **Settings → Team**.

## Run it locally

You need Node 24, pnpm and a Postgres database.

```sh
pnpm install
cp .env.example .env          # then set BETTER_AUTH_SECRET: openssl rand -base64 32
pnpm db:up                    # Postgres 17 in Docker on :5432 (or point DATABASE_URL at any Postgres)
pnpm db:migrate               # migrations + sample data
pnpm dev                      # http://localhost:3000
```

| Script | Does |
|---|---|
| `pnpm dev` | Dev server with hot reload |
| `pnpm build` / `pnpm start` | Production build in `.output/`, then serve it |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm db:generate` | Write a migration from changes to `src/server/schema.ts` |
| `pnpm db:migrate` | Apply migrations (the same script Railway runs before each deploy) |
| `pnpm db:studio` | Drizzle Studio |

## Layout

```
src/
  routes/                 file-based routes
    __root.tsx            <html>, meta, fonts, theme script
    sign-in.tsx, setup.tsx
    _app.tsx              signed-in guard + app shell (sidebar, header, phone tab bar)
    _app/                 dashboard, contacts, companies, deals, settings
    api/health.ts         health check
    api/auth/$.ts         Better Auth handler
  server/
    schema.ts             every table: Better Auth's and the CRM's
    db.server.ts          Drizzle client
    auth.server.ts        Better Auth config
    middleware.ts         requireUser, requireAdmin
    auth.functions.ts     setup, team
    crm.functions.ts      CRM reads and writes
  lib/                    query options, zod schemas, formatting
  components/ui/          button, field, dialog, data table, skeleton/empty/error states
  styles/tokens.css       the brand: colours, fonts, radius (light and dark)
drizzle/                  generated SQL migrations
scripts/migrate.mjs       migrate + seed, used locally and before each deploy
```

## Common changes

**Rebrand.** Edit `src/styles/tokens.css`: `--primary`, its `-foreground`, the three font tokens and `--radius`.
Both themes live there. Change the name in `src/lib/site.ts` and the icons in `public/`. `DESIGN.md` records the
full system.

**Add a page.** Create `src/routes/_app/reports.tsx`. Being under `_app/` makes it signed-in only. Set
`staticData: { title: 'Reports' }` for the header, give it a `pendingComponent` skeleton and an `errorComponent`
(copy any CRM route), and add it to the `NAV` list (and its type) in `src/components/AppShell.tsx`.

**Add a table.**

1. Add it to `src/server/schema.ts`.
2. Run `pnpm db:generate`, and check the SQL it writes to `drizzle/`.
3. Run `pnpm db:migrate`. Commit the migration with the code; Railway applies it on the next deploy.

**Add a server function.** Follow `src/server/crm.functions.ts`:

```ts
export const listThings = createServerFn({ method: 'GET' })
  .middleware([requireUser])          // or requireAdmin
  .handler(async ({ context }) => getDb().select().from(things))
```

Validate input with `.validator(zodSchema)`. Wrap reads in a `queryOptions` in `src/lib/queries.ts`, and run writes
through `useCrmMutation`, which refreshes the lists once a write lands.

**Remove the CRM.** Delete `src/routes/_app/{contacts,companies,deals}.tsx`, `src/server/crm.functions.ts`,
`src/lib/crm.ts`, the CRM tables in `schema.ts` and the seed in `scripts/migrate.mjs`, then `pnpm db:generate`.

**Turn off the sample data.** Set `SEED_SAMPLE_DATA=false`. It's only ever added to an empty database, and you can
delete it from the app.

## Troubleshooting

| Symptom | Check |
|---|---|
| Deploy stops at pre-deploy | The **web** logs: is `DATABASE_URL` set to the Postgres reference, and is Postgres up? |
| Health check fails | `/api/health` returns 503 when the database can't be reached |
| Sign-in loops back to `/sign-in` | `BETTER_AUTH_URL` must be the exact public URL, `https://` included |
| `/setup` redirects to sign-in | An admin already exists. Ask them to add you in Settings → Team |

## Releases

Versions follow [Semantic Versioning](https://semver.org) and are listed under
[Releases](https://github.com/TriptoAfsin/tanstack-start-railway/releases) and in [`CHANGELOG.md`](CHANGELOG.md).
Commits to `main` use [Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`, `docs:` ...).
Release Please keeps a release PR open with the next version and changelog; merging it tags `vX.Y.Z` and publishes
the release. To update a deployed copy, pull the release you want into your fork and push: Railway redeploys and
the pre-deploy step applies any new migrations.

## License

MIT. Community template: not affiliated with or endorsed by TanStack or Railway. The TanStack logo belongs to
TanStack and is used only to show what this is built with.
