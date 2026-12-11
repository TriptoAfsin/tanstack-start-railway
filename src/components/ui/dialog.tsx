import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { IconButton } from './button'

/**
 * A native <dialog>: focus trapping, Escape and the backdrop come from the browser.
 * Render it only while open; closing calls onClose.
 */
export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current
    if (el && !el.open) el.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      aria-labelledby="dialog-title"
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-lg border border-border bg-card p-0 text-foreground"
    >
      <div className="flex items-center justify-between gap-4 border-b border-border py-2 pr-2 pl-5">
        <h2 id="dialog-title" className="text-lg font-semibold">
          {title}
        </h2>
        <IconButton label="Close" onClick={() => ref.current?.close()}>
          <X />
        </IconButton>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  )
}
