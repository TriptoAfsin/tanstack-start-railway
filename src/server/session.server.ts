import { getRequestHeaders } from '@tanstack/react-start/server'
import { getAuth } from './auth.server'

export type SessionUser = {
  id: string
  name: string
  email: string
  role?: string | null
}

/** The signed-in user for this request, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await getAuth().api.getSession({ headers: getRequestHeaders() })
  if (!session) return null
  const { id, name, email, role } = session.user as SessionUser
  return { id, name, email, role }
}
