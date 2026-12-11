import { queryOptions } from '@tanstack/react-query'
import { getViewer } from '~/server/auth.functions'

// Short-lived: route guards re-check it on navigation, and sign in/out clears the cache.
export const viewerQuery = () =>
  queryOptions({ queryKey: ['viewer'], queryFn: () => getViewer(), staleTime: 30_000 })
