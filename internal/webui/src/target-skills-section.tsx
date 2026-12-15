import { useMemo, useState } from 'react'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Button } from '@appica/ui-react/button'
import { Checkbox } from '@appica/ui-react/checkbox'
import { Input } from '@appica/ui-react/input'
import { Spinner } from '@appica/ui-react/spinner'
import { Plus, Search, Refresh, Link as LinkIcon, Unlink } from '@appica/icons-react'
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
    <div className="space-y-4 border border-border rounded-xl p-6 bg-background shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-lg font-semibold flex flex-wrap items-center gap-2">
          <Plus className="size-5 text-foreground-muted" />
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
        <Input
          className="w-full max-w-xs"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            resetView()
          }}
          onClear={() => {
            setQuery('')
            resetView()
          }}
          clearable
          startSlot={<Search />}
          placeholder={t('phSearchTargetSkills')}
          aria-label={t('ariaSearchTargetSkills')}
        />
        <span className="flex-1" />
        {status?.inspected_at && (
          <span className="text-xs text-foreground-muted">
            {t('inspectedAtLabel')} <RelativeTime value={status.inspected_at} />
          </span>
        )}
        <Button size="sm" variant="ghost" disabled={busy} focusableWhenDisabled onClick={links.inspect}>
          {inspecting ? <Spinner data-icon="start" currentColor className="text-[1.2em]" /> : <Refresh data-icon="start" />}
          {inspecting ? t('btnInspecting') : t('btnInspect')}
        </Button>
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
            <span className="text-sm text-foreground-muted">{t('selectedCount', { count: selected.size })}</span>
            <Button size="sm" variant="soft" disabled={busy} focusableWhenDisabled onClick={() => runBulk('link')}>
              <LinkIcon data-icon="start" />
              {t('btnLink')}
            </Button>
            <Button size="sm" variant="outline" disabled={busy} focusableWhenDisabled onClick={() => runBulk('unlink')}>
              <Unlink data-icon="start" />
              {t('btnUnlink')}
            </Button>
          </>
        )}
      </div>

      {actionError !== null && (
        <Alert variant="error">
          <AlertTitle>{t('alertSkillActionFailed')}</AlertTitle>
          <AlertDescription>{getErrorMessage(actionError, 'errInspectingTargetFailed')}</AlertDescription>
        </Alert>
      )}
      {status?.stale && (
        <Alert variant="warning">
          <AlertTitle>{t('distributionStale')}</AlertTitle>
          <AlertDescription>{t('staleObservation', { error: status.inspection_error || status.state_error || '' })}</AlertDescription>
        </Alert>
      )}

      {rows.length === 0 ? (
        <p className="text-foreground-muted text-sm py-6 text-center">{t('emptyTargetSkills')}</p>
      ) : filtered.length === 0 ? (
        <p role="status" className="text-foreground-muted text-sm py-6 text-center">
          {t('emptyTargetSkillsSearch')}
        </p>
      ) : (
        <>
          <label className="flex items-center gap-2 text-sm text-foreground-muted">
            <Checkbox
              checked={allVisibleSelected}
              indeterminate={someVisibleSelected && !allVisibleSelected}
              disabled={busy}
              onCheckedChange={(checked) => toggleSelect(visible.map((r) => r.id), checked)}
              aria-label={t('ariaSelectAllPage')}
            />
            <span aria-hidden>{t('ariaSelectAllPage')}</span>
          </label>
          <div className="space-y-2">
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
          <ListPagination currentPage={currentPage} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
