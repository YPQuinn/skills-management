import { Target } from '@appica/icons-react'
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
    <div className="space-y-4 border border-border rounded-xl p-6 bg-background shadow-sm">
      <h2 className="text-lg font-semibold flex items-center gap-2">
        <Target className="size-5 text-foreground-muted" />
        {heading}
      </h2>
      {targets.length === 0 ? (
        <EmptyState title={t('emptyGroupAssignedTargets')} action={{ to: '/targets', label: t('linkGoToTargets') }} />
      ) : (
        <TargetTable targets={targets} adapters={adapters} label={heading} />
      )}
    </div>
  )
}
