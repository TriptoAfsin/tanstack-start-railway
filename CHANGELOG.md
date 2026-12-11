# Changelog

Versions follow [Semantic Versioning](https://semver.org). Release Please updates this file from commit messages.

## [0.2.0](https://github.com/TriptoAfsin/tanstack-start-railway/compare/v0.1.0...v0.2.0) (2026-12-11)


### Features

* create the first admin from ADMIN_EMAIL and ADMIN_PASSWORD, and pnpm bootstrap for local setup ([ea04480](https://github.com/TriptoAfsin/tanstack-start-railway/commit/ea044808876ab7bafea1df1fa5f6fb601b82e123))

## 0.1.0 (2026-12-11)

### Features

* Ledger CRM starter: dashboard, contacts, companies and deals with create, edit and delete
* Postgres + Drizzle schema and SQL migrations, applied before each deploy by `scripts/migrate.mjs`, with optional sample data
* Better Auth (email and password) through its Drizzle adapter, with the admin plugin, a one-time `/setup` page and team management
* Loading skeletons, empty states and error states on every route; light and dark themes with a header toggle
* Brand tokens in `src/styles/tokens.css`, app icons, OG image and web manifest
* `/api/health` for Railway's health check, and Railway config as code in `.railway/railway.ts`
