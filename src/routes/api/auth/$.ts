import { createFileRoute } from '@tanstack/react-router'
import { getAuth } from '~/server/auth.server'

// Better Auth's endpoints: sign in, sign out, session, admin actions.
export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: ({ request }) => getAuth().handler(request),
      POST: ({ request }) => getAuth().handler(request),
    },
  },
})
