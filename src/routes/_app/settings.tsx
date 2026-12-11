import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import { PageIntro } from '~/components/AppShell'
import { FormError } from '~/components/AuthCard'
import { ThemeToggle } from '~/components/Theme'
import { Button } from '~/components/ui/button'
import { Field, Input, Select } from '~/components/ui/field'
import { ErrorState, Skeleton } from '~/components/ui/states'
import { teamQuery } from '~/lib/queries'
import { errorMessage } from '~/lib/utils'
import { addTeammate } from '~/server/auth.functions'

export const Route = createFileRoute('/_app/settings')({
  staticData: { title: 'Settings' },
  head: () => ({ meta: [{ title: 'Settings' }] }),
  component: Settings,
})

const card = 'rounded-lg border border-border bg-card p-5'

function Settings() {
  const { user } = Route.useRouteContext()
  const isAdmin = user.role === 'admin'
  return (
    <>
      <PageIntro>Your account, the team and how the app looks.</PageIntro>
      <div className="grid gap-4">
        <section aria-labelledby="account" className={card}>
          <h2 id="account" className="text-lg font-semibold">
            Account
          </h2>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[8rem_1fr]">
            <dt className="text-muted-foreground">Name</dt>
            <dd>{user.name}</dd>
            <dt className="text-muted-foreground">Email</dt>
            <dd>{user.email}</dd>
            <dt className="text-muted-foreground">Role</dt>
            <dd>{isAdmin ? 'Admin' : 'Member'}</dd>
          </dl>
        </section>

        <section aria-labelledby="appearance" className={`${card} flex items-center justify-between gap-4`}>
          <div>
            <h2 id="appearance" className="text-lg font-semibold">
              Appearance
            </h2>
            <p className="text-sm text-muted-foreground">Light or dark. It’s also in the header on every page.</p>
          </div>
          <ThemeToggle />
        </section>

        {isAdmin ? <Team /> : null}
      </div>
    </>
  )
}

function Team() {
  const team = useQuery(teamQuery())
  const queryClient = useQueryClient()
  const [errors, setErrors] = useState<Record<string, string>>({})
  const add = useMutation({
    mutationFn: (data: { name: string; email: string; password: string; role: 'user' | 'admin' }) => addTeammate({ data }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['team'] }),
  })

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const form = new FormData(formEl)
    const data = {
      name: String(form.get('name')).trim(),
      email: String(form.get('email')).trim(),
      password: String(form.get('password')),
      role: form.get('role') === 'admin' ? ('admin' as const) : ('user' as const),
    }
    const next: Record<string, string> = {}
    if (!data.name) next.name = 'Add a name'
    if (!data.email.includes('@')) next.email = 'Enter a valid email'
    if (data.password.length < 12) next.password = 'Use at least 12 characters'
    setErrors(next)
    if (Object.keys(next).length) return
    add.mutate(data, { onSuccess: () => formEl.reset() })
  }

  return (
    <section aria-labelledby="team" className={card}>
      <h2 id="team" className="text-lg font-semibold">
        Team
      </h2>
      <p className="text-sm text-muted-foreground">Sign-up is closed. Add people here and give them their password.</p>

      <div className="mt-4">
        {team.isPending ? (
          <div aria-busy="true" aria-label="Loading the team" className="grid gap-3">
            {[0, 1].map((i) => (
              <div key={i} className="flex justify-between gap-6">
                <Skeleton className="w-40" />
                <Skeleton className="w-14" />
              </div>
            ))}
          </div>
        ) : team.isError ? (
          <ErrorState title="Couldn’t load the team" error={team.error} onRetry={() => team.refetch()} />
        ) : (
          <ul className="grid">
            {team.data.map((m) => (
              <li key={m.id} className="flex flex-wrap justify-between gap-x-4 border-b border-border py-2.5 text-sm last:border-0">
                <span>
                  {m.name} <span className="text-muted-foreground">{m.email}</span>
                </span>
                <span className="text-muted-foreground">{m.role === 'admin' ? 'Admin' : 'Member'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-4 border-t border-border pt-5">
        <h3 className="flex items-center gap-2 font-semibold">
          <UserPlus aria-hidden className="size-[18px]" /> Add a teammate
        </h3>
        <FormError message={add.isError ? errorMessage(add.error) : null} />
        {add.isSuccess ? (
          <p role="status" className="text-sm text-muted-foreground">
            Added. They can sign in now.
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" error={errors.name}>
            {(p) => <Input {...p} name="name" autoComplete="off" />}
          </Field>
          <Field label="Email" error={errors.email}>
            {(p) => <Input {...p} name="email" type="email" autoComplete="off" />}
          </Field>
          <Field label="Password" error={errors.password} hint="At least 12 characters.">
            {(p) => <Input {...p} name="password" type="password" autoComplete="new-password" />}
          </Field>
          <Field label="Role">
            {(p) => (
              <Select {...p} name="role" defaultValue="user">
                <option value="user">Member</option>
                <option value="admin">Admin</option>
              </Select>
            )}
          </Field>
        </div>
        <div>
          <Button type="submit" disabled={add.isPending}>
            {add.isPending ? 'Adding…' : 'Add teammate'}
          </Button>
        </div>
      </form>
    </section>
  )
}
