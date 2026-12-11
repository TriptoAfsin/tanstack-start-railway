import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { AuthCard, FormError } from '~/components/AuthCard'
import { Button } from '~/components/ui/button'
import { Field, Input } from '~/components/ui/field'
import { errorMessage } from '~/lib/utils'
import { viewerQuery } from '~/lib/viewer'
import { createFirstAdmin } from '~/server/auth.functions'

// Open only while the database has no users. The server function checks again under a lock, so this page
// being reachable is never what decides who becomes admin.
export const Route = createFileRoute('/setup')({
  beforeLoad: async ({ context }) => {
    const viewer = await context.queryClient.fetchQuery(viewerQuery())
    if (viewer.user) throw redirect({ to: '/dashboard' })
    if (!viewer.needsSetup) throw redirect({ to: '/sign-in' })
  },
  head: () => ({ meta: [{ title: 'Set up your workspace' }] }),
  component: Setup,
})

function Setup() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const create = useMutation({
    mutationFn: (data: { name: string; email: string; password: string }) => createFirstAdmin({ data }),
    onSuccess: async () => {
      queryClient.clear()
      await router.navigate({ to: '/dashboard' })
    },
  })

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const data = {
      name: String(form.get('name')).trim(),
      email: String(form.get('email')).trim(),
      password: String(form.get('password')),
    }
    const errors: Record<string, string> = {}
    if (!data.name) errors.name = 'Add your name'
    if (data.password.length < 12) errors.password = 'Use at least 12 characters'
    setFieldErrors(errors)
    if (Object.keys(errors).length === 0) create.mutate(data)
  }

  return (
    <AuthCard
      title="Create the first admin"
      intro="This page works once. After this, sign-up is closed and admins add people from Settings."
    >
      <form onSubmit={onSubmit} className="grid gap-4" noValidate>
        <FormError message={create.isError ? errorMessage(create.error) : null} />
        <Field label="Your name" error={fieldErrors.name}>
          {(p) => <Input {...p} name="name" autoComplete="name" required autoFocus />}
        </Field>
        <Field label="Email">
          {(p) => <Input {...p} name="email" type="email" autoComplete="email" required />}
        </Field>
        <Field label="Password" error={fieldErrors.password} hint="At least 12 characters.">
          {(p) => <Input {...p} name="password" type="password" autoComplete="new-password" minLength={12} required />}
        </Field>
        <Button type="submit" disabled={create.isPending} className="mt-2 w-full">
          {create.isPending ? 'Creating…' : 'Create admin and sign in'}
        </Button>
      </form>
    </AuthCard>
  )
}
