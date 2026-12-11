import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { AppShell } from '~/components/AppShell'
import { viewerQuery } from '~/lib/viewer'

// Every route under src/routes/_app/ needs a signed-in user. This guard is for navigation only:
// each server function checks the session again (requireUser).
export const Route = createFileRoute('/_app')({
  beforeLoad: async ({ context, location }) => {
    const viewer = await context.queryClient.fetchQuery(viewerQuery())
    if (viewer.needsSetup) throw redirect({ to: '/setup' })
    if (!viewer.user) throw redirect({ to: '/sign-in', search: { redirect: location.href } })
    return { user: viewer.user }
  },
  component: AppLayout,
})

function AppLayout() {
  const { user } = Route.useRouteContext()
  return (
    <AppShell user={user}>
      <Outlet />
    </AppShell>
  )
}
