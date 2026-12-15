import { ToneButton } from '@/components/ui/button'
import { countSyncFilters, SYNC_FILTERS, syncFilterLabelKey, type SyncFilter } from './sync-filter'
import type { Skill } from './skill-api'
import { useLocale } from './locale-context'

// One pressed filter at a time; the counts make each filter's reach visible
// before it is chosen.
export function SyncFilterChips({
  skills,
  value,
  onChange,
}: {
  skills: Skill[]
  value: SyncFilter
  onChange: (next: SyncFilter) => void
}) {
  const { t } = useLocale()
  const counts = countSyncFilters(skills)

  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('ariaFilterSync')}>
      {SYNC_FILTERS.map((filter) => {
        const active = value === filter
        return (
          <ToneButton
            key={filter}
            size="xs"
            variant={active ? 'primary' : 'ghost'}
            aria-pressed={active}
            className="tone-tabular rounded-[var(--tone-radius-pill)]"
            onClick={() => onChange(filter)}
          >
            {t(syncFilterLabelKey[filter], { count: counts[filter] })}
          </ToneButton>
        )
      })}
    </div>
  )
}
