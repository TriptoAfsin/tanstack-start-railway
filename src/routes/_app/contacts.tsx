import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { PageIntro } from '~/components/AppShell'
import { FormActions } from '~/components/crm/FormActions'
import { StageTag } from '~/components/crm/StageTag'
import { Button } from '~/components/ui/button'
import { DataTable, DataTableSkeleton, type Column } from '~/components/ui/data-table'
import { Dialog } from '~/components/ui/dialog'
import { Field, Input, Select } from '~/components/ui/field'
import { EmptyState, RouteError } from '~/components/ui/states'
import { contactInput, formatMoney, type ContactInput } from '~/lib/crm'
import { companiesQuery, contactsQuery } from '~/lib/queries'
import { useCrmMutation } from '~/lib/use-crm-mutation'
import { parseForm } from '~/lib/utils'
import { createContact, deleteContact, updateContact } from '~/server/crm.functions'

type Contact = Awaited<ReturnType<typeof import('~/server/crm.functions').listContacts>>[number]

export const Route = createFileRoute('/_app/contacts')({
  staticData: { title: 'Contacts' },
  head: () => ({ meta: [{ title: 'Contacts' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(contactsQuery()),
  pendingComponent: () => (
    <>
      <PageIntro>People you’re talking to, newest first.</PageIntro>
      <DataTableSkeleton label="Loading contacts" columns={columns} />
    </>
  ),
  errorComponent: (props) => <RouteError {...props} title="Couldn’t load contacts" />,
  component: Contacts,
})

const columns: Column<Contact>[] = [
  { header: 'Name', cell: (c) => c.name },
  { header: 'Company', cell: (c) => c.company ?? <span className="text-muted-foreground">None</span> },
  { header: 'Stage', cell: (c) => <StageTag stage={c.stage} />, skeleton: '4.5rem' },
  { header: 'Value', cell: (c) => (c.valueCents ? formatMoney(c.valueCents) : '–'), numeric: true, skeleton: '4rem' },
  { header: 'Owner', cell: (c) => c.owner ?? '–', skeleton: '3rem' },
]

function Contacts() {
  const { data: contacts } = useSuspenseQuery(contactsQuery())
  const [editing, setEditing] = useState<Contact | 'new' | null>(null)

  const add = (
    <Button onClick={() => setEditing('new')}>
      <Plus aria-hidden /> Add contact
    </Button>
  )

  return (
    <>
      <PageIntro action={contacts.length ? add : undefined}>People you’re talking to, newest first.</PageIntro>
      {contacts.length === 0 ? (
        <EmptyState icon={Users} title="No contacts yet" actions={add}>
          Contacts are the people behind your deals. Add the first one to start tracking conversations.
        </EmptyState>
      ) : (
        <DataTable
          label="Contacts"
          rows={contacts}
          columns={columns}
          onOpen={setEditing}
          card={{
            primary: (c) => c.name,
            aside: (c) => (c.valueCents ? formatMoney(c.valueCents) : null),
            secondary: (c) => (
              <span className="flex items-center gap-2">
                <StageTag stage={c.stage} />
                {c.company}
              </span>
            ),
          }}
        />
      )}
      {editing ? <ContactDialog contact={editing === 'new' ? null : editing} onClose={() => setEditing(null)} /> : null}
    </>
  )
}

function ContactDialog({ contact, onClose }: { contact: Contact | null; onClose: () => void }) {
  const { data: companies } = useQuery(companiesQuery())
  const [errors, setErrors] = useState<Record<string, string>>({})
  const save = useCrmMutation(
    (data: ContactInput) =>
      contact ? updateContact({ data: { ...data, id: contact.id } }) : createContact({ data }),
    onClose,
  )
  const remove = useCrmMutation(() => deleteContact({ data: { id: contact!.id } }), onClose)

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const parsed = parseForm(contactInput, e.currentTarget)
    if (!parsed.ok) return setErrors(parsed.errors)
    setErrors({})
    save.mutate(parsed.values as ContactInput)
  }

  return (
    <Dialog title={contact ? 'Edit contact' : 'Add contact'} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <Field label="Name" error={errors.name}>
          {(p) => <Input {...p} name="name" defaultValue={contact?.name} autoComplete="off" autoFocus />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" error={errors.email}>
            {(p) => <Input {...p} name="email" type="email" defaultValue={contact?.email ?? ''} autoComplete="off" />}
          </Field>
          <Field label="Phone" error={errors.phone}>
            {(p) => <Input {...p} name="phone" type="tel" defaultValue={contact?.phone ?? ''} autoComplete="off" />}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Job title" error={errors.title}>
            {(p) => <Input {...p} name="title" defaultValue={contact?.title ?? ''} autoComplete="off" />}
          </Field>
          <Field label="Company">
            {(p) => (
              <Select {...p} name="companyId" defaultValue={contact?.companyId ?? ''}>
                <option value="">None</option>
                {companies?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <FormActions
          saving={save.isPending}
          saveError={save.error}
          onCancel={onClose}
          onDelete={contact ? () => remove.mutate(undefined) : undefined}
          deleting={remove.isPending}
          deleteError={remove.error}
        />
      </form>
    </Dialog>
  )
}
