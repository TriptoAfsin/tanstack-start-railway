import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Handshake, Plus } from 'lucide-react'
import { useState } from 'react'
import { PageIntro } from '~/components/AppShell'
import { FormActions } from '~/components/crm/FormActions'
import { StageTag } from '~/components/crm/StageTag'
import { Button } from '~/components/ui/button'
import { DataTable, DataTableSkeleton, type Column } from '~/components/ui/data-table'
import { Dialog } from '~/components/ui/dialog'
import { Field, Input, Select } from '~/components/ui/field'
import { EmptyState, RouteError } from '~/components/ui/states'
import { DEAL_STAGES, STAGE_LABEL, dealInput, formatDay, formatMoney, type DealInput } from '~/lib/crm'
import { companiesQuery, contactsQuery, dealsQuery } from '~/lib/queries'
import { useCrmMutation } from '~/lib/use-crm-mutation'
import { parseForm } from '~/lib/utils'
import { createDeal, deleteDeal, updateDeal } from '~/server/crm.functions'

type Deal = Awaited<ReturnType<typeof import('~/server/crm.functions').listDeals>>[number]

export const Route = createFileRoute('/_app/deals')({
  staticData: { title: 'Deals' },
  head: () => ({ meta: [{ title: 'Deals' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dealsQuery()),
  pendingComponent: () => (
    <>
      <PageIntro>Every deal, most recently changed first.</PageIntro>
      <DataTableSkeleton label="Loading deals" columns={columns} />
    </>
  ),
  errorComponent: (props) => <RouteError {...props} title="Couldn’t load deals" />,
  component: Deals,
})

const columns: Column<Deal>[] = [
  { header: 'Deal', cell: (d) => d.title },
  { header: 'Company', cell: (d) => d.company ?? <span className="text-muted-foreground">None</span> },
  { header: 'Stage', cell: (d) => <StageTag stage={d.stage} />, skeleton: '4.5rem' },
  { header: 'Value', cell: (d) => formatMoney(d.valueCents), numeric: true, skeleton: '4rem' },
  { header: 'Updated', cell: (d) => formatDay(d.updatedAt), numeric: true, skeleton: '3rem' },
]

function Deals() {
  const { data: deals } = useSuspenseQuery(dealsQuery())
  const [editing, setEditing] = useState<Deal | 'new' | null>(null)
  const add = (
    <Button onClick={() => setEditing('new')}>
      <Plus aria-hidden /> Add deal
    </Button>
  )

  return (
    <>
      <PageIntro action={deals.length ? add : undefined}>Every deal, most recently changed first.</PageIntro>
      {deals.length === 0 ? (
        <EmptyState icon={Handshake} title="No deals yet" actions={add}>
          A deal is a sale you’re working on. Move it through the stages as it progresses.
        </EmptyState>
      ) : (
        <DataTable
          label="Deals"
          rows={deals}
          columns={columns}
          onOpen={setEditing}
          card={{
            primary: (d) => d.title,
            aside: (d) => formatMoney(d.valueCents),
            secondary: (d) => (
              <span className="flex items-center gap-2">
                <StageTag stage={d.stage} />
                {d.company}
              </span>
            ),
          }}
        />
      )}
      {editing ? <DealDialog deal={editing === 'new' ? null : editing} onClose={() => setEditing(null)} /> : null}
    </>
  )
}

function DealDialog({ deal, onClose }: { deal: Deal | null; onClose: () => void }) {
  const { data: companies } = useQuery(companiesQuery())
  const { data: contacts } = useQuery(contactsQuery())
  const [errors, setErrors] = useState<Record<string, string>>({})
  const save = useCrmMutation(
    (data: DealInput) => (deal ? updateDeal({ data: { ...data, id: deal.id } }) : createDeal({ data })),
    onClose,
  )
  const remove = useCrmMutation(() => deleteDeal({ data: { id: deal!.id } }), onClose)

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const parsed = parseForm(dealInput, e.currentTarget)
    if (!parsed.ok) return setErrors(parsed.errors)
    setErrors({})
    save.mutate(parsed.values as unknown as DealInput)
  }

  return (
    <Dialog title={deal ? 'Edit deal' : 'Add deal'} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate className="grid gap-4">
        <Field label="Title" error={errors.title}>
          {(p) => <Input {...p} name="title" defaultValue={deal?.title} autoComplete="off" autoFocus />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Stage" error={errors.stage}>
            {(p) => (
              <Select {...p} name="stage" defaultValue={deal?.stage ?? 'lead'}>
                {DEAL_STAGES.map((s) => (
                  <option key={s} value={s}>
                    {STAGE_LABEL[s]}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Value (USD)" error={errors.value}>
            {(p) => (
              <Input
                {...p}
                name="value"
                inputMode="decimal"
                defaultValue={deal ? String(deal.valueCents / 100) : ''}
                placeholder="0"
                className="font-mono"
              />
            )}
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company">
            {(p) => (
              <Select {...p} name="companyId" defaultValue={deal?.companyId ?? ''}>
                <option value="">None</option>
                {companies?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <Field label="Contact">
            {(p) => (
              <Select {...p} name="contactId" defaultValue={deal?.contactId ?? ''}>
                <option value="">None</option>
                {contacts?.map((c) => (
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
          onDelete={deal ? () => remove.mutate(undefined) : undefined}
          deleting={remove.isPending}
          deleteError={remove.error}
        />
      </form>
    </Dialog>
  )
}
