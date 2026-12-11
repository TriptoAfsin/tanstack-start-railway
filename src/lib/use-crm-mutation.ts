import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CRM_KEYS } from './queries'

/** A mutation that refreshes every CRM screen when it succeeds. */
export function useCrmMutation<TVars, TResult>(fn: (vars: TVars) => Promise<TResult>, onDone?: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: async () => {
      await Promise.all(CRM_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey: [...queryKey] })))
      onDone?.()
    },
  })
}
