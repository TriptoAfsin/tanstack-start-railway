# TanStack Start on Railway

A production-ready TanStack Start app for Railway: Postgres with Drizzle, email and password sign-in with Better Auth,
a first-admin setup page, migrations that run before each deploy, a health check, and light and dark themes you can
rebrand from one tokens file.

> Work in progress. The code, the full docs and the "Deploy on Railway" button land here once the template is tested.

## Planned contents

- TanStack Start (React, Vite, Nitro) on Node 24
- Postgres + Drizzle ORM, migrations in `drizzle/`, applied by a pre-deploy step
- Better Auth (email and password) with its Drizzle adapter, so auth tables share the app's schema and migrations;
  `/setup` creates the first admin, then closes
- A small CRM as the worked example: a dashboard plus contacts, companies and deals (list, create, edit, delete),
  each with loading skeletons, empty and error states
- `/api/health` for Railway's health check
- Tailwind CSS v4 + shadcn/ui, light and dark mode

## License

MIT. Not affiliated with or endorsed by TanStack or Railway.
