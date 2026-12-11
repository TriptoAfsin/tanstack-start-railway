// `pnpm bootstrap`: everything a fresh clone needs before `pnpm dev`.
// 1. Writes .env from .env.example (once), with a generated BETTER_AUTH_SECRET.
// 2. Starts Postgres in Docker, unless DATABASE_URL points somewhere other than localhost:5432.
// 3. Applies migrations and the sample data (scripts/migrate.mjs).
// Safe to run again: it never overwrites an existing .env.
import { execSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'

const step = (msg) => console.log(`\n▸ ${msg}`)

step('.env')
if (existsSync('.env')) {
  console.log('  kept the existing .env')
} else {
  copyFileSync('.env.example', '.env')
  const env = readFileSync('.env', 'utf8').replace(
    /^BETTER_AUTH_SECRET=.*$/m,
    `BETTER_AUTH_SECRET=${randomBytes(32).toString('base64url')}`,
  )
  writeFileSync('.env', env)
  console.log('  wrote .env with a new BETTER_AUTH_SECRET')
}
process.loadEnvFile('.env')

step('Postgres')
const url = process.env.DATABASE_URL ?? ''
if (/@(localhost|127\.0\.0\.1):5432\//.test(url)) {
  try {
    execSync('docker compose up -d db', { stdio: 'inherit' })
  } catch {
    console.error('\n  Docker isn\'t running. Start Docker Desktop, or set DATABASE_URL in .env to any Postgres, then run pnpm bootstrap again.')
    process.exit(1)
  }
} else {
  console.log('  using DATABASE_URL from .env')
}

step('Migrations and sample data')
execSync('node scripts/migrate.mjs', { stdio: 'inherit' })

const envAdmin = process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD
console.log(`\n✓ Ready. Run: pnpm dev, then open http://localhost:3000`)
console.log(
  envAdmin
    ? `  Sign in as ${process.env.ADMIN_EMAIL} with ADMIN_PASSWORD from .env.`
    : '  The first page asks you to create the admin (or set ADMIN_EMAIL and ADMIN_PASSWORD in .env).',
)
