import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { admin } from 'better-auth/plugins'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { getDb, schema } from './db.server'

let instance: ReturnType<typeof createAuth> | undefined

function createAuth() {
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    database: drizzleAdapter(getDb(), {
      provider: 'pg',
      schema: { user: schema.user, session: schema.session, account: schema.account, verification: schema.verification },
    }),
    emailAndPassword: {
      enabled: true,
      // Nobody can sign themselves up. The first admin comes from /setup, everyone else is added by an admin.
      disableSignUp: true,
      minPasswordLength: 12,
    },
    session: {
      // Keeps a short-lived signed copy of the session in a cookie, so most requests skip the session query.
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    plugins: [admin(), tanstackStartCookies()],
  })
}

// Created on first use so that building the app doesn't need DATABASE_URL.
export function getAuth() {
  instance ??= createAuth()
  return instance
}
