import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { buttonClass } from './ui/button'

export function RootError({ error }: ErrorComponentProps) {
  const router = useRouter()
  console.error(error)
  return (
    <div role="alert" className="mx-auto grid max-w-md justify-items-start gap-3 px-6 py-24">
      <h1 className="text-2xl font-semibold">This page didn’t load</h1>
      <p className="text-muted-foreground">
        {error instanceof Error && error.message ? error.message : 'Something went wrong on our side.'}
      </p>
      <div className="mt-2 flex gap-2">
        <button type="button" className={buttonClass('primary')} onClick={() => router.invalidate()}>
          Try again
        </button>
        <Link to="/" className={buttonClass('secondary')}>
          Go home
        </Link>
      </div>
    </div>
  )
}

export function NotFound() {
  return (
    <div className="mx-auto grid max-w-md justify-items-start gap-3 px-6 py-24">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground">The link may be old, or the page was moved.</p>
      <Link to="/" className={buttonClass('primary', 'mt-2')}>
        Go home
      </Link>
    </div>
  )
}
