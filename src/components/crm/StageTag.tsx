import { STAGE_LABEL, type DealStage } from '~/lib/crm'
import { cn } from '~/lib/utils'

export function StageTag({ stage }: { stage: DealStage | null }) {
  if (!stage) return <span className="text-muted-foreground">No deal</span>
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium',
        stage === 'lost' ? 'bg-muted text-muted-foreground' : 'bg-primary/12 text-foreground',
      )}
    >
      {STAGE_LABEL[stage]}
    </span>
  )
}
