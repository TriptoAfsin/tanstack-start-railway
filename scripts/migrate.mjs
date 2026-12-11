// Runs as Railway's pre-deploy command (see .railway/railway.ts) before each new deployment gets traffic.
// 1. Waits for Postgres. 2. Applies pending Drizzle migrations. 3. On an empty database, adds sample CRM data
// so the first screen isn't blank (turn that off with SEED_SAMPLE_DATA=false).
// If this exits non-zero the deploy stops and the running version keeps serving.
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'

try {
  process.loadEnvFile?.()
} catch {}

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL is not set. Locally: copy .env.example to .env. On Railway: add a Postgres service.')
  process.exit(1)
}

const sql = postgres(url, { max: 1, connect_timeout: 10, onnotice: () => {} })

// On a brand-new project Postgres may still be starting. Railway doesn't retry a failed pre-deploy, so wait here.
for (let attempt = 1; ; attempt++) {
  try {
    await sql`select 1`
    break
  } catch (error) {
    if (attempt >= 20) throw error
    console.log(`waiting for Postgres (attempt ${attempt}/20): ${error.message}`)
    await new Promise((r) => setTimeout(r, 3000))
  }
}

await migrate(drizzle(sql), { migrationsFolder: './drizzle' })
console.log('✓ migrations applied')

const seedWanted = (process.env.SEED_SAMPLE_DATA ?? 'true').toLowerCase() !== 'false'
const [{ count }] = await sql`select count(*)::int as count from companies`
if (seedWanted && count === 0) {
  const ago = (days) => new Date(Date.now() - days * 86_400_000).toISOString()
  await sql.begin(async (tx) => {
    const companies = [
      ['Northwind Traders', 'northwind.com'],
      ['Lumen Health', 'lumenhealth.io'],
      ['Harbor & Pine', 'harborandpine.co'],
      ['Kestrel Labs', 'kestrel.dev'],
    ]
    const ids = {}
    for (const [name, domain] of companies) {
      const [row] = await tx`insert into companies (name, domain) values (${name}, ${domain}) returning id`
      ids[name] = row.id
    }
    const people = [
      ['Maya Chen', 'maya@northwind.com', 'Head of Operations', 'Northwind Traders', 'Northwind annual plan', 'proposal', 12000_00, 2],
      ['Jonah Reyes', 'jonah@lumenhealth.io', 'CTO', 'Lumen Health', 'Lumen pilot', 'qualified', 6500_00, 5],
      ['Priya Natarajan', 'priya@harborandpine.co', 'Founder', 'Harbor & Pine', 'Harbor & Pine rollout', 'won', 8200_00, 1],
      ['Sam Okafor', 'sam@kestrel.dev', 'Engineering Manager', 'Kestrel Labs', 'Kestrel team seats', 'lead', 4800_00, 9],
      ['Lena Fischer', 'lena@northwind.com', 'Finance Lead', 'Northwind Traders', 'Northwind add-on', 'lead', 2600_00, 12],
      ['Tomás Silva', 'tomas@lumenhealth.io', 'Product Manager', 'Lumen Health', 'Lumen expansion', 'lost', 9000_00, 20],
    ]
    for (const [name, email, title, company, deal, stage, cents, days] of people) {
      const [c] = await tx`
        insert into contacts (name, email, title, company_id, created_at)
        values (${name}, ${email}, ${title}, ${ids[company]}, ${ago(days)}) returning id`
      const closed = stage === 'won' || stage === 'lost' ? new Date().toISOString() : null
      await tx`
        insert into deals (title, stage, value_cents, company_id, contact_id, closed_at, created_at, updated_at)
        values (${deal}, ${stage}, ${cents}, ${ids[company]}, ${c.id}, ${closed}, ${ago(days)}, ${ago(days / 2)})`
    }
    await tx`insert into activities (text, created_at) values ('Sample data added. Delete it any time.', now())`
  })
  console.log('✓ added sample CRM data (set SEED_SAMPLE_DATA=false to skip)')
}

await sql.end()
