import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { z } from 'zod'
import { AuthCard, FormError } from '~/components/AuthCard'
import { Button } from '~/components/ui/button'
import { Field, Input } from '~/components/ui/field'
import { authClient } from '~/lib/auth-client'
import { viewerQuery } from '~/lib/viewer'

export const Route = createFileRoute('/sign-in')({
  validateSearch: z.object({ redirect: z.string().optional() }),
  beforeLoad: async ({ context }) => {
    const viewer = await context.queryClient.fetchQuery(viewerQuery())
    if (viewer.user) throw redirect({ to: '/dashboard' })
    if (viewer.needsSetup) throw redirect({ to: '/setup' })
  },
  loader: async ({ context }) => ({ adminFromEnv: (await context.queryClient.fetchQuery(viewerQuery())).adminFromEnv }),
  head: () => ({ meta: [{ title: 'Sign in' }] }),
  component: SignIn,
})

function SignIn() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { redirect: next } = Route.useSearch()
  const { adminFromEnv } = Route.useLoaderData()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setPending(true)
    setError(null)
    const { error } = await authClient.signIn.email({
      email: String(form.get('email')),
      password: String(form.get('password')),
    })
    if (error) {
      setPending(false)
      setError(error.status === 401 ? 'That email and password don’t match.' : (error.message ?? 'Sign in failed.'))
      return
    }
    queryClient.clear()
    // Only same-site paths, so the redirect parameter can't send people elsewhere.
    const target = next?.startsWith('/') && !next.startsWith('//') ? next : '/dashboard'
    await router.navigate({ to: target })
  }

  return (
    <AuthCard title="Sign in" intro="Use the email and password your admin gave you.">
      <form onSubmit={onSubmit} className="grid gap-4">
        <FormError message={error} />
        <Field label="Email">
          {(p) => <Input {...p} name="email" type="email" autoComplete="email" required autoFocus />}
        </Field>
        <Field label="Password">
          {(p) => <Input {...p} name="password" type="password" autoComplete="current-password" required />}
        </Field>
        <Button type="submit" disabled={pending} className="mt-2 w-full">
          {pending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
      {adminFromEnv && (
        <p className="mt-6 border-t border-border pt-4 text-sm text-muted-foreground">
          First time here? Sign in with the <code className="font-mono text-foreground">ADMIN_EMAIL</code> you set when
          deploying. The password is the <code className="font-mono text-foreground">ADMIN_PASSWORD</code> variable
          on the web service in Railway.
        </p>
      )}
    </AuthCard>
  )
}
