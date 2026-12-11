import { useState } from 'react'
import { Button } from '~/components/ui/button'
import { errorMessage } from '~/lib/utils'
import { FormError } from '../AuthCard'

/**
 * Save and cancel for a record dialog, plus delete with a second-click confirm when editing.
 */
export function FormActions({
  saving,
  saveError,
  onCancel,
  onDelete,
  deleting,
  deleteError,
}: {
  saving: boolean
  saveError: unknown
  onCancel: () => void
  onDelete?: () => void
  deleting?: boolean
  deleteError?: unknown
}) {
  const [confirming, setConfirming] = useState(false)
  const error = saveError ?? deleteError
  return (
    <div className="grid gap-4">
      <FormError message={error ? errorMessage(error) : null} />
      <div className="flex flex-wrap items-center gap-2">
        {onDelete ? (
          confirming ? (
            <Button variant="destructive" disabled={deleting} onClick={onDelete}>
              {deleting ? 'Deleting…' : 'Yes, delete'}
            </Button>
          ) : (
            <Button variant="ghost" className="text-destructive" onClick={() => setConfirming(true)}>
              Delete
            </Button>
          )
        ) : null}
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </div>
    </div>
  )
}
