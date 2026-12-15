import type { ComponentType } from 'react'
import { Button } from '@appica/ui-react/button'
import { Checkbox } from '@appica/ui-react/checkbox'
import { Spinner } from '@appica/ui-react/spinner'
import { Tooltip, TooltipTrigger, TooltipContent } from '@appica/ui-react/tooltip'
import { Link as LinkIcon, Unlink, Trash, Check, AlertTriangle, Clock } from '@appica/icons-react'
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
  icon: ComponentType<{ className?: string }>
  label: string
  tooltip: string
  busy: boolean
  disabled: boolean
  destructive?: boolean
  onClick: () => void
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled}
            focusableWhenDisabled
            onClick={onClick}
            aria-label={label}
            className={destructive ? 'text-error-emphasis hover:text-error-emphasis' : undefined}
          >
            {busy ? <Spinner currentColor className="size-4" /> : <Icon className="size-4" />}
          </Button>
        }
      />
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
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
      <StatusLabel icon={AlertTriangle} tone="error">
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
    <div className="flex items-center gap-2.5 rounded-lg border border-border px-3 py-2.5">
      <Checkbox checked={selected} disabled={disabled} onCheckedChange={onSelect} aria-label={t('ariaSelectSkill', { name: row.name })} />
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
        <Button variant="soft" size="sm" disabled={disabled} focusableWhenDisabled onClick={() => onAction('adopt')}>
          {busyAction === 'adopt' ? <Spinner data-icon="start" currentColor className="text-[1.2em]" /> : <Check data-icon="start" />}
          {busyAction === 'adopt' ? t('btnAdopting') : t('btnAdopt')}
        </Button>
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
          icon={Trash}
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
