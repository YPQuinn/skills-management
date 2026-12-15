import { useMemo, useState } from 'react'
import { Layers, Link as LinkIcon, RefreshCw, Unlink } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneCard } from '@/components/ui/card'
import { ToneCheckbox } from '@/components/ui/checkbox'
import type { DistributionStatus } from './distribution-api'
import type { GroupSummary } from './group-api'
import type { Skill } from './skill-api'
import type { Assignment, DesiredSkill } from './target-api'
import { useLocale } from './locale-context'
import { useNotifySuccess } from './notify-success'
import { paginate } from './pagination-items'
import { ListPagination } from './list-pagination'
import { RelativeTime } from './relative-time'
import { buildSkillRows, canLink, canUnlink, countFilters, matchesFilter, type SkillFilter } from './target-skills-model'
import { TargetSkillRow } from './target-skill-row'
import { useTargetLinks } from './use-target-links'
import { TargetSkillsAdd } from './target-skills-add'
import { TargetGroupAssignments } from './target-group-assignments'
import { TargetDistributeAction } from './target-distribute-dialog'
import { TargetSkillFilterChips } from './target-skill-filter-chips'
import { EmptyState, SearchInput } from './page-parts'

interface TargetSkillsSectionProps {
  targetId: number
  desiredSkills: DesiredSkill[]
  groupAssignments: Assignment[]
  availableSkills: Skill[]
  availableGroups: GroupSummary[]
  initialStatus: DistributionStatus | null
  submitting: boolean
  onAddAssignment: (kind: 'skill' | 'group', subjectIds: number[]) => Promise<DesiredSkill[]>
  onRemoveAssignments: (assignmentIds: number[]) => Promise<void>
}

export function TargetSkillsSection(props: TargetSkillsSectionProps) {
  const { targetId, desiredSkills, submitting, onAddAssignment, onRemoveAssignments } = props
  const { t, getErrorMessage } = useLocale()
  const notify = useNotifySuccess()
  const links = useTargetLinks(targetId, props.initialStatus)
  const { status, inspecting, actionError, run } = links
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<SkillFilter>('all')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Set<number>>(new Set())

  const rows = useMemo(() => buildSkillRows(desiredSkills, status), [desiredSkills, status])
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return rows.filter(
      (r) => matchesFilter(r, filter) && (!needle || r.name.toLowerCase().includes(needle) || r.slug.toLowerCase().includes(needle)),
    )
  }, [rows, query, filter])
  const { totalPages, currentPage, visible } = paginate(filtered, page)
  const busy = inspecting || links.bulkBusy || links.rowBusy !== null || submitting

  const resetView = () => {
    setPage(1)
    setSelected(new Set())
  }
  const toggleSelect = (ids: number[], checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      for (const id of ids) {
        if (checked) next.add(id)
        else next.delete(id)
      }
      return next
    })

  const runBulk = async (action: 'link' | 'unlink') => {
    const ids = rows.filter((r) => selected.has(r.id) && (action === 'link' ? canLink(r) : canUnlink(r))).map((r) => r.id)
    if (ids.length === 0 || !(await links.bulk(action, ids))) return
    setSelected(new Set())
    notify(action === 'link' ? t('toastLinked') : t('toastUnlinked'), { description: t('toastLinkCount', { count: ids.length }) })
  }

  const handleAdd = (kind: 'skill' | 'group', ids: number[]) =>
    run(async () => {
      const present = new Set(desiredSkills.map((d) => d.id))
      // Skill IDs are known here, so duplicates are caught before any POST.
      // A Group's members aren't known until it is expanded, so detect from
      // the new desired set whether it contributed any Skill.
      const fresh = kind === 'skill' ? ids.filter((id) => !present.has(id)) : ids
      const updated = fresh.length > 0 ? await onAddAssignment(kind, fresh) : []
      if (!updated.some((d) => !present.has(d.id))) {
        notify(t('toastAlreadyAdded'), { description: t(kind === 'skill' ? 'toastAlreadyAddedSkill' : 'toastAlreadyAddedGroup') })
      }
      setPage(1)
    })

  const allVisibleSelected = visible.length > 0 && visible.every((r) => selected.has(r.id))
  const someVisibleSelected = visible.some((r) => selected.has(r.id))

  return (
    <section className="space-y-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <h2 className="tone-tabular flex items-center gap-2 text-[length:var(--tone-text-base)] font-semibold text-[var(--tone-ink)]">
          <Layers size={16} strokeWidth={1.5} className="text-[var(--tone-ink-muted)]" aria-hidden />
          {t('directAssignmentsHeading', { count: desiredSkills.length })}
        </h2>
        <TargetSkillsAdd
          availableSkills={props.availableSkills}
          availableGroups={props.availableGroups}
          submitting={submitting}
          onAdd={handleAdd}
        />
      </div>
      <TargetGroupAssignments groups={props.groupAssignments} disabled={busy} onRemove={(id) => run(() => onRemoveAssignments([id]))} />

      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={query}
          onChange={(value) => {
            setQuery(value)
            resetView()
          }}
          placeholder={t('phSearchTargetSkills')}
          label={t('ariaSearchTargetSkills')}
        />
        <span className="flex-1" />
        {status?.inspected_at && (
          <span className="text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
            {t('inspectedAtLabel')} <RelativeTime value={status.inspected_at} />
          </span>
        )}
        <ToneButton size="sm" variant="ghost" disabled={busy} loading={inspecting} onClick={links.inspect}>
          <RefreshCw strokeWidth={1.5} aria-hidden />
          {inspecting ? t('btnInspecting') : t('btnInspect')}
        </ToneButton>
        <TargetDistributeAction targetId={targetId} disabled={busy} onDistributed={links.refresh} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <TargetSkillFilterChips
          counts={countFilters(rows)}
          value={filter}
          onChange={(next) => {
            setFilter(next)
            resetView()
          }}
        />
        <span className="flex-1" />
        {selected.size > 0 && (
          <>
            <span className="tone-tabular text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
              {t('selectedCount', { count: selected.size })}
            </span>
            <ToneButton size="sm" variant="secondary" disabled={busy} onClick={() => runBulk('link')}>
              <LinkIcon strokeWidth={1.5} aria-hidden />
              {t('btnLink')}
            </ToneButton>
            <ToneButton size="sm" variant="ghost" disabled={busy} onClick={() => runBulk('unlink')}>
              <Unlink strokeWidth={1.5} aria-hidden />
              {t('btnUnlink')}
            </ToneButton>
          </>
        )}
      </div>

      {actionError !== null && (
        <ToneCallout tone="destructive" title={t('alertSkillActionFailed')}>
          {getErrorMessage(actionError, 'unknownError')}
        </ToneCallout>
      )}
      {status?.stale && (
        <ToneCallout tone="warning" title={t('distributionStale')}>
          {t('staleObservation', { error: status.inspection_error || status.state_error || '' })}
        </ToneCallout>
      )}

      {rows.length === 0 ? (
        <EmptyState title={t('emptyTargetSkills')} />
      ) : filtered.length === 0 ? (
        <EmptyState title={t('emptyTargetSkillsSearch')} />
      ) : (
        <>
          {/* One card, one borderless row per Skill: the rows share the card's edge. */}
          <ToneCard className="overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-[var(--tone-border-subtle)] bg-[var(--tone-bg-subtle)] px-4 py-2">
              <ToneCheckbox
                size="sm"
                label={t('ariaSelectAllPage')}
                labelClassName="text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]"
                checked={allVisibleSelected ? true : someVisibleSelected ? 'indeterminate' : false}
                disabled={busy}
                onCheckedChange={(checked) => toggleSelect(visible.map((r) => r.id), checked)}
              />
            </div>
            <div className="divide-y divide-[var(--tone-border-subtle)]">
              {visible.map((row) => (
                <TargetSkillRow
                  key={row.id}
                  row={row}
                  selected={selected.has(row.id)}
                  disabled={busy}
                  busyAction={links.rowBusy?.id === row.id ? links.rowBusy.action : null}
                  onSelect={(checked) => toggleSelect([row.id], checked)}
                  onAction={(action) =>
                    links.rowAction(row.id, action, async () => {
                      if (row.directAssignmentId !== undefined) await onRemoveAssignments([row.directAssignmentId])
                    })
                  }
                />
              ))}
            </div>
          </ToneCard>
          <ListPagination currentPage={currentPage} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </section>
  )
}
