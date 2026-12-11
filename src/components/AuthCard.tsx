import { Wordmark } from './Logo'
import { ThemeToggle } from './Theme'

/** The centred card used by sign in and first-admin setup. */
export function AuthCard({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-16 items-center justify-between px-4 sm:px-8">
        <Wordmark />
        <ThemeToggle />
      </header>
      <main className="grid flex-1 place-items-center px-4 pb-16">
        <div className="w-full max-w-[400px] rounded-lg border border-border bg-card p-6 sm:p-8">
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="mt-1.5 mb-6 text-muted-foreground">{intro}</p>
          {children}
        </div>
      </main>
    </div>
  )
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-md border border-destructive/50 px-3 py-2 text-sm text-destructive">
      {message}
    </p>
  )
}
