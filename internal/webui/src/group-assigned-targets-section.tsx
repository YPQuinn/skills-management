import { Link } from 'react-router-dom'
import { ArrowRight, Target } from '@appica/icons-react'
import type { GroupTarget } from './group-api'
import type { TargetAdapter } from './target-api'
import { TargetTable } from './target-table'
import { useLocale } from './locale-context'

export function GroupAssignedTargetsSection({
  targets,
  adapters,
}: {
  targets: GroupTarget[]
  adapters: TargetAdapter[]
}) {
  const { t } = useLocale()

  return (
    <div className="space-y-4 border border-border rounded-xl p-6 bg-background shadow-sm">
      <div>
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Target className="size-5 text-foreground-muted" />
          {t('groupAssignedTargetsHeading', { count: targets.length })}
        </h2>
        {targets.length > 0 && (
          <p className="text-foreground-muted text-sm mt-1">{t('groupAssignedTargetsSubtitle')}</p>
        )}
      </div>
      {targets.length === 0 ? (
        <div className="space-y-3 py-2">
          <p className="text-foreground-muted text-sm">{t('emptyGroupAssignedTargets')}</p>
          <Link
            to="/targets"
            className="inline-flex items-center gap-1 text-sm font-medium underline decoration-border underline-offset-2 hover:decoration-foreground"
          >
            {t('linkGoToTargets')}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : (
        <TargetTable
          targets={targets}
          adapters={adapters}
          label={t('groupAssignedTargetsHeading', { count: targets.length })}
        />
      )}
    </div>
  )
}
