import { ToneButton } from '@/components/ui/button'
import type { DictionaryKey } from './locale-dictionary'
import type { SkillFilter } from './target-skills-model'
import { useLocale } from './locale-context'

const FILTER_LABELS: Record<SkillFilter, DictionaryKey> = {
  all: 'targetFilterAll',
  linked: 'targetFilterLinked',
  unlinked: 'targetFilterUnlinked',
  orphan: 'targetFilterPendingRemoval',
}

// Counts cover every Target Skill, not the visible page; the Pending removal
// filter appears only while there is something to remove.
export function TargetSkillFilterChips({
  counts,
  value,
  onChange,
}: {
  counts: Record<SkillFilter, number>
  value: SkillFilter
  onChange: (next: SkillFilter) => void
}) {
  const { t } = useLocale()
  const filters = (Object.keys(FILTER_LABELS) as SkillFilter[]).filter((f) => f !== 'orphan' || counts.orphan > 0)
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('ariaFilterTargetSkills')}>
      {filters.map((filter) => {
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
            {t(FILTER_LABELS[filter], { count: counts[filter] })}
          </ToneButton>
        )
      })}
    </div>
  )
}
