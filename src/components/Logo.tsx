import { site } from '~/lib/site'

/** The app's mark: a rounded square in the primary colour. It follows the theme, so a rebrand recolours it. */
export function Mark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="9" fill="var(--primary)" />
      <path d="M10 9.5v13h12" fill="none" stroke="var(--primary-foreground)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 15.5h7" fill="none" stroke="var(--primary-foreground)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <Mark />
      <span className="font-heading text-[17px] font-semibold">{site.name}</span>
    </span>
  )
}
