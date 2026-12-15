import { Link } from 'react-router-dom'
import { Clock, Target } from 'lucide-react'
import { ToneBadge } from '@/components/ui/badge'
import {
  ToneTable,
  ToneTableBody,
  ToneTableCaption,
  ToneTableCell,
  ToneTableHead,
  ToneTableHeader,
  ToneTableRow,
} from '@/components/ui/table'
import type { TargetAdapter, TargetSummary } from './target-api'
import { adapterLabel, scopeLabel } from './target-labels'
import { outcomeKey, outcomeMark } from './target-distribution-labels'
import { AgentLogo } from './agent-logo'
import { CopyablePath } from './copyable-path'
import { StatusLabel } from './status-label'
import { useLocale } from './locale-context'
import { useListLinkState } from './use-list-params'
import { resourcePath } from './api'

type TargetRowData = Pick<
  TargetSummary,
  'id' | 'name' | 'path' | 'adapter' | 'scope' | 'project_root' | 'last_result' | 'stale'
>

function TargetGlyph() {
  return (
    <span
      aria-hidden
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--tone-radius-sm)] bg-[var(--tone-bg-subtle)] text-[var(--tone-ink-muted)]"
    >
      <Target size={14} strokeWidth={1.5} />
    </span>
  )
}

export function TargetTable({
  targets,
  adapters,
  label,
}: {
  targets: TargetRowData[]
  adapters: TargetAdapter[]
  label: string
}) {
  const { t } = useLocale()
  const linkState = useListLinkState()
  return (
    // The bordered card clips its corners; the wrapper still scrolls sideways on narrow screens.
    <ToneTable aria-label={label} wrapperClassName="overflow-x-auto" className="min-w-[700px]">
      <ToneTableCaption className="sr-only">{label}</ToneTableCaption>
      <ToneTableHeader>
        <ToneTableRow>
          <ToneTableHead>{t('colName')}</ToneTableHead>
          <ToneTableHead>{t('colAdapter')}</ToneTableHead>
          <ToneTableHead>{t('colScope')}</ToneTableHead>
          <ToneTableHead>{t('colPath')}</ToneTableHead>
          <ToneTableHead>{t('colLastResult')}</ToneTableHead>
        </ToneTableRow>
      </ToneTableHeader>
      <ToneTableBody>
        {targets.map((target) => (
          <ToneTableRow key={target.id}>
            <ToneTableCell className="font-medium text-[var(--tone-ink)]">
              <span className="flex items-center gap-2.5">
                <TargetGlyph />
                <Link
                  to={resourcePath('/targets', target.id, target.name)}
                  state={linkState}
                  className="underline-offset-2 hover:underline"
                >
                  {target.name}
                </Link>
              </span>
            </ToneTableCell>
            <ToneTableCell>
              <ToneBadge icon={<AgentLogo adapterKey={target.adapter} className="size-3.5" />}>
                {adapterLabel(target.adapter, adapters, t)}
              </ToneBadge>
            </ToneTableCell>
            <ToneTableCell className="text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
              {scopeLabel(target.scope, t)}
              {target.project_root ? <span className="font-mono"> ({target.project_root})</span> : null}
            </ToneTableCell>
            <ToneTableCell className="text-[length:var(--tone-text-xs)] text-[var(--tone-ink-muted)]" title={target.path}>
              <CopyablePath value={target.path} />
            </ToneTableCell>
            <ToneTableCell>
              <div className="flex flex-wrap items-center gap-1.5">
                {target.last_result ? (
                  <StatusLabel {...outcomeMark(target.last_result)}>{t(outcomeKey(target.last_result))}</StatusLabel>
                ) : (
                  <span className="text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
                    {t('distributionNever')}
                  </span>
                )}
                {target.stale && (
                  <StatusLabel icon={Clock} tone="warning">
                    {t('distributionStale')}
                  </StatusLabel>
                )}
              </div>
            </ToneTableCell>
          </ToneTableRow>
        ))}
      </ToneTableBody>
    </ToneTable>
  )
}
