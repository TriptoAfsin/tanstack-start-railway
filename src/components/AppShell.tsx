import { useQueryClient } from '@tanstack/react-query'
import { Link, useMatches, useRouter } from '@tanstack/react-router'
import { Building2, Handshake, LayoutDashboard, LogOut, Settings, Users, type LucideIcon } from 'lucide-react'
import { authClient } from '~/lib/auth-client'
import type { SessionUser } from '~/server/session.server'
import { Mark, Wordmark } from './Logo'
import { ThemeToggle } from './Theme'
import { IconButton } from './ui/button'

const NAV: { to: '/dashboard' | '/contacts' | '/companies' | '/deals' | '/settings'; label: string; icon: LucideIcon }[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/companies', label: 'Companies', icon: Building2 },
  { to: '/deals', label: 'Deals', icon: Handshake },
  { to: '/settings', label: 'Settings', icon: Settings },
]

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}

function useSignOut() {
  const router = useRouter()
  const queryClient = useQueryClient()
  return async () => {
    await authClient.signOut()
    queryClient.clear()
    await router.navigate({ to: '/sign-in' })
  }
}

/**
 * Rail nav beside the content on desktop; under 40rem (Tailwind `sm`) a top bar plus a bottom tab bar.
 * The header carries the page title, the theme toggle and the account.
 */
export function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const matches = useMatches()
  const title = [...matches].reverse().find((m) => m.staticData?.title)?.staticData.title
  const signOut = useSignOut()

  return (
    <div className="min-h-dvh sm:grid sm:grid-cols-[232px_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-card focus:px-4 focus:py-2"
      >
        Skip to content
      </a>

      {/* Rail: desktop and tablet */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-border p-4 sm:flex">
        <div className="px-2 pt-1">
          <Wordmark />
        </div>
        <nav aria-label="Main" className="grid gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex h-10 items-center gap-3 rounded-full px-3 text-[15px] text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
              activeProps={{ className: 'bg-primary/12 !text-foreground font-medium', 'aria-current': 'page' }}
            >
              <Icon aria-hidden className="size-[18px]" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 rounded-lg border border-border p-2.5">
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-sm font-medium">
            {initials(user.name)}
          </span>
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-sm font-medium">{user.name}</span>
            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
          </span>
          <IconButton label="Sign out" onClick={signOut} className="size-9">
            <LogOut />
          </IconButton>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col pb-[calc(64px+env(safe-area-inset-bottom))] sm:pb-0">
        {/* Header: on phones it's the top bar with the mark; on desktop the page title. */}
        <header className="sticky top-0 z-20 border-b border-border bg-background">
          <div className="mx-auto flex h-14 w-full max-w-[1120px] items-center gap-2 px-3 sm:h-16 sm:px-8">
          <Link to="/dashboard" aria-label="Dashboard" className="rounded-md sm:hidden">
            <Mark />
          </Link>
          <h1 className="ml-1 truncate text-[17px] font-semibold sm:ml-0 sm:text-2xl">{title}</h1>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <IconButton label="Sign out" onClick={signOut} className="sm:hidden">
              <LogOut />
            </IconButton>
          </div>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>

      {/* Bottom tab bar: phones */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        {NAV.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="grid h-16 place-items-center content-center gap-1 border-t-2 border-transparent text-[11px] text-muted-foreground"
            activeProps={{ className: '!border-primary !text-foreground font-medium', 'aria-current': 'page' }}
          >
            <Icon aria-hidden className="size-5" />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  )
}

/** The row under the header: one sentence on the page, and its main action. */
export function PageIntro({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <p className="text-muted-foreground">{children}</p>
      {action}
    </div>
  )
}
