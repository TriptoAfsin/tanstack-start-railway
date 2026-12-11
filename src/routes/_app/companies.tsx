import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Building2, Plus } from 'lucide-react'
import { useState } from 'react'
import { PageIntro } from '~/components/AppShell'
import { FormActions } from '~/components/crm/FormActions'
import { Button } from '~/components/ui/button'
import { DataTable, DataTableSkeleton, type Column } from '~/components/ui/data-table'
import { Dialog } from '~/components/ui/dialog'
import { Field, Input } from '~/components/ui/field'
import { EmptyState, RouteError } from '~/components/ui/states'
import { companyInput, formatMoney, type CompanyInput } from '~/lib/crm'
import { companiesQuery } from '~/lib/queries'
import { useCrmMutation } from '~/lib/use-crm-mutation'
import { parseForm } from '~/lib/utils'
import { createCompany, deleteCompany, updateCompany } from '~/server/crm.functions'

type Company = Awaited<ReturnType<typeof import('~/server/crm.functions').listCompanies>>[number]

export const Route = createFileRoute('/_app/companies')({
  staticData: { title: 'Companies' },
  head: () => ({ meta: [{ title: 'Companies' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(companiesQuery()),
  pendingComponent: () => (
    <>
      <PageIntro>The organisations your contacts and deals belong to.</PageIntro>
      <DataTableSkeleton label="Loading companies" columns={columns} />
    </>
  ),
  errorComponent: (props) => <RouteError {...props} title="Couldn’t load companies" />,
  component: Companies,
})

const columns: Column<Company>[] = [
  { header: 'Name', cell: (c) => c.name },
  { header: 'Website', cell: (c) => c.domain ?? <span className="text-muted-foreground">None</span> },
  { header: 'Contacts', cell: (c) => c.contactCount, numeric: true, skeleton: '1.5rem' },
  { header: 'Open deals', cell: (c) => (c.openCents ? formatMoney(c.openCents) : '–'), numeric: true, skeleton: '4rem' },
]

function Companies() {
  const { data: companies } = useSuspenseQuery(companiesQuery())
  const [editing, setEditing] = useState<Company | 'new' | null>(null)
  const add = (
    <Button onClick={() => setEditing('new')}>
      <Plus aria-hidden /> Add company
    </Button>
  )

  return (
    <>
      <PageIntro action={companies.length ? add : undefined}>The organisations your contacts and deals belong to.</PageIntro>
      {companies.length === 0 ? (
        <EmptyState icon={Building2} title="No companies yet" actions={add}>
          Group contacts and deals by the company they work for.
        </EmptyState>
      ) : (
        <DataTable
          label="Companies"
          rows={companies}
          columns={columns}
          onOpen={setEditing}
          card={{
            primary: (c) => c.name,
            aside: (c) => (c.openCents ? formatMoney(c.openCents) : null),
            secondary: (c) => `${c.contactCount} ${c.contactCount === 1 ? 'contact' : 'contacts'}${c.domain ? `, ${c.domain}` : ''}`,
          }}
        />
      )}
      {editing ? <CompanyDialog company={editing === 'new' ? null : editing} onClose={() => setEditing(null)} /> : null}
    </>
  )
}

function CompanyDialog({ company, onClose }: { company: Company | null; onClose: () => void }) {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const save = useCrmMutation(
    (data: CompanyInput) => (company ? updateCompany({ data: { ...data, id: company.id } }) : createCompany({ data })),
    onClose,
  )
  const remove = useCrmMutation(() => deleteCompany({ data: { id: company!.id } }), onClose)

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const parsed = parseForm(companyInput, e.currentTarget)
    if (!parsed.ok) return setErrors(parsed.errors)
    setErrors({})
    save.mutate(parsed.values as CompanyInput)
  }

  return (
    <Dialog title={company ? 'Edit company' : 'Add company'} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <Field label="Name" error={errors.name}>
          {(p) => <Input {...p} name="name" defaultValue={company?.name} autoComplete="off" autoFocus />}
        </Field>
        <Field label="Website" error={errors.domain} hint="For example northwind.com">
          {(p) => <Input {...p} name="domain" defaultValue={company?.domain ?? ''} autoComplete="off" />}
        </Field>
        <FormActions
          saving={save.isPending}
          saveError={save.error}
          onCancel={onClose}
          onDelete={company ? () => remove.mutate(undefined) : undefined}
          deleting={remove.isPending}
          deleteError={remove.error}
        />
        {company && company.contactCount > 0 ? (
          <p className="text-sm text-muted-foreground">Deleting keeps its contacts and deals; they just lose the company.</p>
        ) : null}
      </form>
    </Dialog>
  )
}
