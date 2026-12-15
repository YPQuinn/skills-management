import { Tooltip, TooltipTrigger, TooltipContent } from '@appica/ui-react/tooltip'
import { CircleCheck, CircleX } from '@appica/icons-react'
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
    <Tooltip>
      <TooltipTrigger
        render={
          <span tabIndex={0} className="cursor-help">
            <StatusLabel icon={CircleX} tone="error" size={size}>
              {t('statusUnavailable')}
            </StatusLabel>
          </span>
        }
      />
      <TooltipContent className="max-w-xs">{t('statusUnavailableTip')}</TooltipContent>
    </Tooltip>
  )
}
