import { cn } from '~/lib/utils'
import { Skeleton } from './states'

export type Column<T> = {
  header: string
  cell: (row: T) => React.ReactNode
  /** Right-aligned and in the mono face: money, counts, dates. */
  numeric?: boolean
  /** Skeleton bar width for this column, e.g. '60%'. */
  skeleton?: string
}

/**
 * A table on desktop; on phones each row becomes a two-line card: `primary` and `aside` on top, `secondary` below.
 * Clicking a row (or pressing Enter on its button) calls onOpen.
 */
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  label,
  onOpen,
  card,
}: {
  rows: T[]
  columns: Column<T>[]
  label: string
  onOpen: (row: T) => void
  card: { primary: (row: T) => React.ReactNode; aside?: (row: T) => React.ReactNode; secondary?: (row: T) => React.ReactNode }
}) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-lg border border-border bg-card sm:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{label}</caption>
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              {columns.map((c) => (
                <th key={c.header} scope="col" className={cn('px-4 py-3 font-medium', c.numeric && 'text-right')}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                onClick={() => onOpen(row)}
                className="cursor-pointer border-b border-border transition-colors duration-150 last:border-0 hover:bg-muted/60"
              >
                {columns.map((c, i) => (
                  <td key={c.header} className={cn('px-4 py-3', c.numeric && 'text-right font-mono tabular-nums')}>
                    {i === 0 ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onOpen(row)
                        }}
                        className="rounded-sm text-left font-medium"
                      >
                        {c.cell(row)}
                      </button>
                    ) : (
                      c.cell(row)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul aria-label={label} className="grid gap-2 sm:hidden">
        {rows.map((row) => (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => onOpen(row)}
              className="grid w-full gap-1 rounded-lg border border-border bg-card px-4 py-3 text-left"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate font-medium">{card.primary(row)}</span>
                {card.aside ? <span className="shrink-0 font-mono text-sm tabular-nums">{card.aside(row)}</span> : null}
              </span>
              {card.secondary ? <span className="text-sm text-muted-foreground">{card.secondary(row)}</span> : null}
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}

/** The loading state for a DataTable: same columns, six rows. */
export function DataTableSkeleton({ columns, label }: { columns: Pick<Column<never>, 'header' | 'numeric' | 'skeleton'>[]; label: string }) {
  const rows = Array.from({ length: 6 }, (_, i) => i)
  return (
    <div aria-busy="true" aria-label={label}>
      <div className="hidden overflow-hidden rounded-lg border border-border bg-card sm:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              {columns.map((c) => (
                <th key={c.header} scope="col" className={cn('px-4 py-3 font-medium', c.numeric && 'text-right')}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r} className="border-b border-border last:border-0">
                {columns.map((c, i) => (
                  <td key={c.header} className="px-4 py-[15px]">
                    <Skeleton
                      className={cn(c.numeric && 'ml-auto')}
                      style={{ width: c.skeleton ?? (i === 0 ? `${70 - ((r * 13) % 30)}%` : '55%') }}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-2 sm:hidden">
        {rows.map((r) => (
          <div key={r} className="grid gap-2.5 rounded-lg border border-border bg-card px-4 py-4">
            <div className="flex justify-between gap-6">
              <Skeleton style={{ width: `${55 - ((r * 11) % 20)}%` }} />
              <Skeleton className="w-16" />
            </div>
            <Skeleton className="h-3" style={{ width: '40%' }} />
          </div>
        ))}
      </div>
    </div>
  )
}
