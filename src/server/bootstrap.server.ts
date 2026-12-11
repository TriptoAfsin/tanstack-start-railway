import { count, eq, sql } from 'drizzle-orm'
import { getAuth } from './auth.server'
import { getDb, schema } from './db.server'

/**
 * The admin from the environment. On Railway the template asks for ADMIN_EMAIL and generates ADMIN_PASSWORD,
 * so a fresh deploy has its admin before anyone opens the URL and /setup is never open to the public.
 *
 * - No users yet, both variables set: creates that admin.
 * - ADMIN_RESET_PASSWORD=true: sets ADMIN_EMAIL's password to ADMIN_PASSWORD on the next start (for when the
 *   admin is locked out). Remove the flag afterwards.
 * - Neither variable set (typical locally): nothing happens and /setup creates the first admin instead.
 */
export function adminFromEnv() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD ?? ''
  if (!email || !password) return null
  return { email, password, name: process.env.ADMIN_NAME?.trim() || email.split('@')[0] }
}

let ready: Promise<void> | undefined

/** Runs once per server process, on the first request that needs to know whether setup is done. */
export function ensureAdminFromEnv() {
  ready ??= run().catch((error) => {
    ready = undefined // try again on the next request
    console.error('[admin] could not create the admin from ADMIN_EMAIL:', error instanceof Error ? error.message : error)
  })
  return ready
}

async function run() {
  const admin = adminFromEnv()
  if (!admin) return
  if (admin.password.length < 12) {
    console.error('[admin] ADMIN_PASSWORD needs at least 12 characters. Skipping; /setup stays available.')
    return
  }
  const auth = getAuth()
  const db = getDb()

  await db.transaction(async (tx) => {
    // Same lock as /setup, so the two can't both create a first admin.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('first-admin-setup'))`)
    const [{ value }] = await tx.select({ value: count() }).from(schema.user)
    if (value > 0) return
    await auth.api.createUser({ body: { email: admin.email, password: admin.password, name: admin.name, role: 'admin' } })
    console.log(`[admin] created ${admin.email} from ADMIN_EMAIL`)
  })

  if (process.env.ADMIN_RESET_PASSWORD?.toLowerCase() === 'true') {
    const [found] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.email, admin.email))
    if (!found) return console.error(`[admin] ADMIN_RESET_PASSWORD: no user ${admin.email}`)
    const ctx = await auth.$context
    await ctx.internalAdapter.updatePassword(found.id, await ctx.password.hash(admin.password))
    await db.update(schema.user).set({ role: 'admin', banned: false }).where(eq(schema.user.id, found.id))
    console.log(`[admin] reset the password of ${admin.email}. Remove ADMIN_RESET_PASSWORD now.`)
  }
}
