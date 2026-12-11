import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

// `*.server.ts` files never reach the browser bundle: Start's import protection fails the build if client code
// imports one, so DATABASE_URL and the driver stay on the server.

type Db = ReturnType<typeof drizzle<typeof schema>>
let db: Db | undefined

export function getDb(): Db {
  if (!db) {
    const url = process.env.DATABASE_URL
    if (!url) {
      throw new Error('DATABASE_URL is not set. Run `pnpm db:up` locally, or add a Postgres service on Railway.')
    }
    // One pool per process: Railway runs a long-lived server, so connections are reused across requests.
    db = drizzle(postgres(url, { max: 10 }), { schema })
  }
  return db
}

export { schema }
