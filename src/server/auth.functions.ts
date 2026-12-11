import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { count, sql } from 'drizzle-orm'
import { z } from 'zod'
import { getAuth } from './auth.server'
import { getDb, schema } from './db.server'
import { adminFromEnv, ensureAdminFromEnv } from './bootstrap.server'
import { requireAdmin } from './middleware'
import { getSessionUser } from './session.server'

async function userCount() {
  const [{ value }] = await getDb().select({ value: count() }).from(schema.user)
  return value
}

/** Who is signed in, and whether the app still needs its first admin. Used by route guards. */
export const getViewer = createServerFn({ method: 'GET' }).handler(async () => {
  const user = await getSessionUser()
  if (user) return { user, needsSetup: false, adminFromEnv: false }
  await ensureAdminFromEnv()
  // adminFromEnv only says the variables exist, so the sign-in page can point to them. It never exposes the email.
  return { user: null, needsSetup: (await userCount()) === 0, adminFromEnv: adminFromEnv() !== null }
})

export const needsSetup = createServerFn({ method: 'GET' }).handler(async () => {
  await ensureAdminFromEnv()
  return (await userCount()) === 0
})

const newUserSchema = z.object({
  name: z.string().trim().min(1, 'Add a name').max(120),
  email: z.email('Enter a valid email').max(254),
  password: z.string().min(12, 'Use at least 12 characters').max(128),
})

/**
 * Creates the first admin, then signs them in. Works only while there are no users: after that /setup is closed
 * for good, and new people are added from Settings by an admin.
 */
export const createFirstAdmin = createServerFn({ method: 'POST' })
  .validator(newUserSchema)
  .handler(async ({ data }) => {
    const auth = getAuth()
    // A transaction-scoped advisory lock: two people submitting /setup at the same moment can't both become admin.
    const created = await getDb().transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext('first-admin-setup'))`)
      const [{ value }] = await tx.select({ value: count() }).from(schema.user)
      if (value > 0) return false
      await auth.api.createUser({ body: { ...data, role: 'admin' } })
      return true
    })
    if (!created) throw new Error('This app already has an admin. Sign in instead.')
    await auth.api.signInEmail({ body: { email: data.email, password: data.password }, headers: getRequestHeaders() })
    return { ok: true }
  })

/** Admins add teammates here. They sign in with the password the admin gives them. */
export const addTeammate = createServerFn({ method: 'POST' })
  .middleware([requireAdmin])
  .validator(newUserSchema.extend({ role: z.enum(['user', 'admin']).default('user') }))
  .handler(async ({ data }) => {
    try {
      await getAuth().api.createUser({ body: data })
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      if (/exist/i.test(message)) throw new Error('Someone with that email is already on the team.')
      throw error
    }
    return { ok: true }
  })

export const listTeam = createServerFn({ method: 'GET' })
  .middleware([requireAdmin])
  .handler(async () =>
    getDb()
      .select({ id: schema.user.id, name: schema.user.name, email: schema.user.email, role: schema.user.role })
      .from(schema.user)
      .orderBy(schema.user.createdAt),
  )
