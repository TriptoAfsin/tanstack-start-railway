import { createMiddleware } from '@tanstack/react-start'
import { getSessionUser } from './session.server'

/**
 * Put this on every server function that reads or writes app data:
 *
 *   createServerFn().middleware([requireUser]).handler(({ context }) => context.user)
 *
 * It rejects calls without a session, so a page being hidden is never the only protection.
 */
export const requireUser = createMiddleware({ type: 'function' }).server(async ({ next }) => {
  const user = await getSessionUser()
  if (!user) throw new Error('You are signed out. Sign in again to continue.')
  return next({ context: { user } })
})

/** Same as requireUser, and the user must be an admin. */
export const requireAdmin = createMiddleware({ type: 'function' })
  .middleware([requireUser])
  .server(async ({ next, context }) => {
    if (context.user.role !== 'admin') throw new Error('Only admins can do that.')
    return next()
  })
