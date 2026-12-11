import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import { useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { CircleAlert, type LucideIcon } from 'lucide-react'
import { cn, errorMessage } from '~/lib/utils'
import { Button } from './button'

// The four states every data region has (DESIGN.md): loading, empty, error, full.

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div aria-hidden className={cn('skeleton h-4', className)} style={style} />
}

export function EmptyState({
  icon: Icon,
  title,
  children,
  actions,
}: {
  icon: LucideIcon
  title: string
  children: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <div className="grid justify-items-center gap-3 rounded-lg border border-dashed border-border px-6 py-14 text-center">
      <Icon aria-hidden className="size-8 text-muted-foreground" strokeWidth={1.5} />
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-sm text-muted-foreground">{children}</p>
      {actions ? <div className="mt-2 flex flex-wrap justify-center gap-2">{actions}</div> : null}
    </div>
  )
}

export function ErrorState({ title, error, onRetry }: { title: string; error: unknown; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="grid justify-items-start gap-3 rounded-lg border border-destructive/50 bg-card p-6 sm:grid-cols-[auto_1fr] sm:gap-x-4"
    >
      <CircleAlert aria-hidden className="size-6 text-destructive" />
      <div className="grid gap-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-muted-foreground">{errorMessage(error)}</p>
        <p className="text-sm text-muted-foreground">
          If this keeps happening, check that the database is running and the app’s logs on Railway.
        </p>
      </div>
      <Button variant="secondary" onClick={onRetry} className="sm:col-start-2">
        Try again
      </Button>
    </div>
  )
}

/** A route errorComponent: shows the error state and retries the loader and its queries. */
export function RouteError({ error, title }: ErrorComponentProps & { title: string }) {
  const router = useRouter()
  const { reset } = useQueryErrorResetBoundary()
  return (
    <ErrorState
      title={title}
      error={error}
      onRetry={() => {
        reset()
        void router.invalidate()
      }}
    />
  )
}
