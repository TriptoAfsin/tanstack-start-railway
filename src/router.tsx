import { QueryClient } from '@tanstack/react-query'
import { createRouter } from '@tanstack/react-router'
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query'
import { NotFound, RootError } from './components/RootStates'
import { routeTree } from './routeTree.gen'

export function getRouter() {
  // A fresh QueryClient per request on the server, one per tab in the browser.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 15_000, retry: 1 } },
  })

  const router = createRouter({
    routeTree,
    context: { queryClient },
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    // Show a route's skeleton if its data takes longer than 150ms, and keep it at least 300ms so it doesn't flash.
    defaultPendingMs: 150,
    defaultPendingMinMs: 300,
    defaultErrorComponent: RootError,
    defaultNotFoundComponent: NotFound,
    scrollRestoration: true,
  })

  // Dehydrates queries fetched during SSR into the HTML stream and hydrates them in the browser.
  setupRouterSsrQueryIntegration({ router, queryClient })

  return router
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
  interface StaticDataRouteOption {
    /** Shown in the app header. */
    title?: string
  }
}
