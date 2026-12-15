import type { ComponentType } from 'react'
import { Check, Clock, Link as LinkIcon, Trash2, TriangleAlert, Unlink } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneCheckbox } from '@/components/ui/checkbox'
import { ToneTooltip } from '@/components/ui/tooltip'
import { StatusLabel } from './status-label'
import { SkillCardIdentity, type SkillCardSource } from './skill-identity'
import { useLocale } from './locale-context'
import type { SkillRow } from './target-skills-model'
import { resourcePath } from './api'

export type RowAction = 'link' | 'unlink' | 'adopt' | 'remove'

interface TargetSkillRowProps {
  row: SkillRow
  selected: boolean
  disabled: boolean
  busyAction: RowAction | null
  onSelect: (checked: boolean) => void
  onAction: (action: RowAction) => void
}

function rowSources(row: SkillRow, originDirect: string): SkillCardSource[] {
  const sources: SkillCardSource[] = []
  if (row.directAssignmentId !== undefined) sources.push({ label: originDirect })
  for (const group of row.groups) {
    sources.push({ label: group.name, href: resourcePath('/groups', group.id, group.name) })
  }
  return sources
}

function IconAction({
  icon: Icon,
  label,
  tooltip,
  busy,
  disabled,
  destructive,
  onClick,
}: {
  icon: ComponentType<{ strokeWidth?: number; 'aria-hidden'?: boolean }>
  label: string
  tooltip: string
  busy: boolean
  disabled: boolean
  destructive?: boolean
  onClick: () => void
}) {
  return (
    <ToneTooltip content={tooltip}>
      <ToneButton
        variant="ghost"
        size="icon-sm"
        disabled={disabled}
        loading={busy}
        onClick={onClick}
        aria-label={label}
        className={destructive ? 'text-[var(--tone-danger-ink)]' : 'text-[var(--tone-ink-muted)]'}
      >
        <Icon strokeWidth={1.5} aria-hidden />
      </ToneButton>
    </ToneTooltip>
  )
}

function ObservedMark({ row }: { row: SkillRow }) {
  const { t } = useLocale()
  if (row.orphan) {
    return (
      <StatusLabel icon={Clock} tone="warning">
        {t('linkStatePendingRemoval')}
      </StatusLabel>
    )
  }
  if (row.observed === 'conflict') {
    return (
      <StatusLabel icon={TriangleAlert} tone="error">
        {t('observedConflict')}
      </StatusLabel>
    )
  }
  if (row.observed === 'broken_link') {
    return (
      <StatusLabel icon={Unlink} tone="warning">
        {t('observedBrokenLink')}
      </StatusLabel>
    )
  }
  return null
}

export function TargetSkillRow({ row, selected, disabled, busyAction, onSelect, onAction }: TargetSkillRowProps) {
  const { t } = useLocale()
  const canAdopt = !row.orphan && !row.linked && row.observed === 'conflict' && row.adoptable
  const mark = <ObservedMark row={row} />

  return (
    // A borderless row: the list's card draws the only edge.
    <div className="flex items-center gap-2.5 px-4 py-2.5">
      <ToneCheckbox
        size="sm"
        checked={selected}
        disabled={disabled}
        onCheckedChange={onSelect}
        aria-label={t('ariaSelectSkill', { name: row.name })}
      />
      <SkillCardIdentity
        skillId={row.id}
        name={row.name}
        slug={row.slug}
        sources={rowSources(row, t('originDirect'))}
        trailing={<span className="ml-1.5 inline-flex items-center empty:hidden">{mark}</span>}
      />

      {row.linked || row.orphan ? (
        <IconAction
          icon={Unlink}
          label={busyAction === 'unlink' ? t('btnUnlinking') : t('ariaUnlinkSkill', { name: row.name })}
          tooltip={busyAction === 'unlink' ? t('btnUnlinking') : t('btnUnlink')}
          busy={busyAction === 'unlink'}
          disabled={disabled}
          onClick={() => onAction('unlink')}
        />
      ) : canAdopt ? (
        <ToneButton
          variant="secondary"
          size="sm"
          disabled={disabled}
          loading={busyAction === 'adopt'}
          onClick={() => onAction('adopt')}
        >
          <Check strokeWidth={1.5} aria-hidden />
          {busyAction === 'adopt' ? t('btnAdopting') : t('btnAdopt')}
        </ToneButton>
      ) : (
        <IconAction
          icon={LinkIcon}
          label={busyAction === 'link' ? t('btnLinking') : t('ariaLinkSkill', { name: row.name })}
          tooltip={busyAction === 'link' ? t('btnLinking') : t('btnLink')}
          busy={busyAction === 'link'}
          disabled={disabled}
          onClick={() => onAction('link')}
        />
      )}

      {row.directAssignmentId !== undefined && (
        <IconAction
          icon={Trash2}
          label={t('ariaRemoveSkill', { name: row.name })}
          tooltip={t('btnRemove')}
          busy={busyAction === 'remove'}
          disabled={disabled}
          destructive
          onClick={() => onAction('remove')}
        />
      )}
    </div>
  )
}
