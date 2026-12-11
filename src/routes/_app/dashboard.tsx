import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { Activity } from 'lucide-react'
import { PageIntro } from '~/components/AppShell'
import { buttonClass } from '~/components/ui/button'
import { EmptyState, RouteError, Skeleton } from '~/components/ui/states'
import { STAGE_LABEL, formatMoney, timeAgo } from '~/lib/crm'
import { dashboardQuery } from '~/lib/queries'

export const Route = createFileRoute('/_app/dashboard')({
  staticData: { title: 'Dashboard' },
  head: () => ({ meta: [{ title: 'Dashboard' }] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQuery()),
  pendingComponent: DashboardSkeleton,
  errorComponent: (props) => <RouteError {...props} title="Couldn’t load the dashboard" />,
  component: Dashboard,
})

const card = 'rounded-lg border border-border bg-card p-5'

function Tile({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className={card}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 font-mono text-[28px] leading-none tabular-nums">{value}</p>
      <p className="mt-2 text-sm text-muted-foreground">{note}</p>
    </div>
  )
}

function Dashboard() {
  const { data } = useSuspenseQuery(dashboardQuery())
  const max = Math.max(1, ...data.pipeline.map((p) => p.cents))
  const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`

  return (
    <>
      <PageIntro>Where your pipeline stands today.</PageIntro>
      <div className="grid gap-4 sm:grid-cols-3">
        <Tile label="Open deals" value={formatMoney(data.openCents)} note={plural(data.openCount, 'deal')} />
        <Tile label="Won this month" value={formatMoney(data.wonCents)} note={plural(data.wonCount, 'deal')} />
        <Tile label="Contacts" value={String(data.contactCount)} note="in the CRM" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section aria-labelledby="pipeline" className={card}>
          <h2 id="pipeline" className="text-lg font-semibold">
            Pipeline by stage
          </h2>
          {data.openCount === 0 ? (
            <p className="mt-3 text-muted-foreground">
              No open deals. <Link to="/deals" className="text-foreground underline underline-offset-4">Add a deal</Link> to see it here.
            </p>
          ) : (
            <dl className="mt-4 grid gap-4">
              {data.pipeline.map((p) => (
                <div key={p.stage} className="grid gap-1.5">
                  <div className="flex justify-between gap-4 text-sm">
                    <dt>
                      {STAGE_LABEL[p.stage]} <span className="text-muted-foreground">({p.count})</span>
                    </dt>
                    <dd className="font-mono tabular-nums">{formatMoney(p.cents)}</dd>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full origin-left rounded-full bg-primary"
                      style={{ transform: `scaleX(${p.cents / max})` }}
                    />
                  </div>
                </div>
              ))}
            </dl>
          )}
        </section>

        <section aria-labelledby="recent" className={card}>
          <h2 id="recent" className="text-lg font-semibold">
            Recent activity
          </h2>
          {data.recent.length === 0 ? (
            <div className="mt-4">
              <EmptyState icon={Activity} title="Nothing yet" actions={<Link to="/contacts" className={buttonClass()}>Add a contact</Link>}>
                Changes to contacts, companies and deals show up here.
              </EmptyState>
            </div>
          ) : (
            <ul className="mt-3 grid">
              {data.recent.map((a) => (
                <li key={a.id} className="flex justify-between gap-4 border-b border-border py-2.5 text-sm last:border-0">
                  <span className="min-w-0">
                    {a.text}
                    {a.actor ? <span className="text-muted-foreground"> by {a.actor}</span> : null}
                  </span>
                  <time dateTime={a.createdAt} className="shrink-0 font-mono text-muted-foreground">
                    {timeAgo(a.createdAt)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the dashboard">
      <PageIntro>Where your pipeline stands today.</PageIntro>
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className={card}>
            <Skeleton className="w-24" />
            <Skeleton className="mt-3 h-7 w-32" />
            <Skeleton className="mt-3 h-3 w-16" />
          </div>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className={card}>
          <Skeleton className="h-5 w-36" />
          <div className="mt-5 grid gap-5">
            {[80, 55, 35].map((w) => (
              <div key={w} className="grid gap-2">
                <div className="flex justify-between">
                  <Skeleton className="w-20" />
                  <Skeleton className="w-16" />
                </div>
                <Skeleton className="h-2 rounded-full" style={{ width: `${w}%` }} />
              </div>
            ))}
          </div>
        </div>
        <div className={card}>
          <Skeleton className="h-5 w-32" />
          <div className="mt-4 grid gap-4">
            {[70, 60, 75, 50].map((w) => (
              <div key={w} className="flex justify-between gap-6">
                <Skeleton style={{ width: `${w}%` }} />
                <Skeleton className="w-10" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
