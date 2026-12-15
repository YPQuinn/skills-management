import { CircleCheck, CircleX } from 'lucide-react'
import { ToneTooltip } from '@/components/ui/tooltip'
import { StatusLabel, type StatusSize } from './status-label'
import { useLocale } from './locale-context'

// An unavailable Source is always stale: it keeps the Inventory of its last
// successful check. One label says so, and the tooltip explains what is shown.
export function SourceStatusBadge({ available, size = 'sm' }: { available: boolean; size?: StatusSize }) {
  const { t } = useLocale()

  if (available) {
    return (
      <StatusLabel icon={CircleCheck} tone="muted" size={size}>
        {t('statusAvailable')}
      </StatusLabel>
    )
  }
  return (
    <ToneTooltip content={t('statusUnavailableTip')}>
      <span tabIndex={0} className="tone-focus inline-flex cursor-help rounded-[var(--tone-radius-sm)]">
        <StatusLabel icon={CircleX} tone="error" size={size}>
          {t('statusUnavailable')}
        </StatusLabel>
      </span>
    </ToneTooltip>
  )
}
