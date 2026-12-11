import { cn } from '~/lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive'

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-primary-foreground hover:opacity-90',
  secondary: 'border border-border bg-card text-foreground hover:bg-muted',
  ghost: 'text-muted-foreground hover:bg-muted hover:text-foreground',
  destructive: 'border border-destructive/40 text-destructive hover:bg-destructive/10',
}

export const buttonClass = (variant: Variant = 'primary', className?: string) =>
  cn(
    'inline-flex h-11 sm:h-10 shrink-0 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium',
    'transition-[opacity,background-color,color,transform] duration-150 active:scale-[0.98]',
    'disabled:pointer-events-none disabled:opacity-60 [&_svg]:size-4',
    variants[variant],
    className,
  )

export function Button({
  variant,
  className,
  type = 'button',
  ...props
}: React.ComponentProps<'button'> & { variant?: Variant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />
}

/** Square icon button: 44px hit target, always labelled. */
export function IconButton({
  label,
  className,
  ...props
}: React.ComponentProps<'button'> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-grid size-11 place-items-center rounded-full text-muted-foreground transition-colors duration-150',
        'hover:bg-muted hover:text-foreground [&_svg]:size-[18px]',
        className,
      )}
      {...props}
    />
  )
}
