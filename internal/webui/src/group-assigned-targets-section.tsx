import { Target } from 'lucide-react'
import type { GroupTarget } from './group-api'
import type { TargetAdapter } from './target-api'
import { TargetTable } from './target-table'
import { useLocale } from './locale-context'
import { EmptyState } from './page-parts'

export function GroupAssignedTargetsSection({
  targets,
  adapters,
}: {
  targets: GroupTarget[]
  adapters: TargetAdapter[]
}) {
  const { t } = useLocale()
  const heading = t('groupAssignedTargetsHeading', { count: targets.length })

  return (
    <section className="space-y-4">
      <h2 className="flex items-center gap-2 text-[length:var(--tone-text-base)] font-semibold text-[var(--tone-ink)]">
        <Target size={16} strokeWidth={1.5} className="text-[var(--tone-ink-muted)]" aria-hidden />
        {heading}
      </h2>
      {targets.length === 0 ? (
        <EmptyState title={t('emptyGroupAssignedTargets')} action={{ to: '/targets', label: t('linkGoToTargets') }} />
      ) : (
        <TargetTable targets={targets} adapters={adapters} label={heading} />
      )}
    </section>
  )
}
