import { Link } from 'react-router-dom'
import { AlertTriangle, CircleCheck, CircleDashed, CircleX } from 'lucide-react'
import { ToneCheckbox } from '@/components/ui/checkbox'
import {
  ToneTable,
  ToneTableBody,
  ToneTableCaption,
  ToneTableCell,
  ToneTableHead,
  ToneTableHeader,
  ToneTableRow,
} from '@/components/ui/table'
import { SlugOverrideDialog } from './slug-override-dialog'
import type { SourceEntry } from './source-api'
import type { Skill, ImportResponse, ImportItemResult, ImportStatus } from './skill-api'
import type { DictionaryKey } from './locale-dictionary'
import { StatusLabel, type StatusIcon, type StatusTone } from './status-label'
import { useLocale } from './locale-context'
import { resourcePath } from './api'

function truncate(value: string, max = 80): string {
  return value.length > max ? value.slice(0, max - 1) + '…' : value
}

const IMPORT_MARK: Record<ImportStatus, { icon: StatusIcon; tone: StatusTone; key: DictionaryKey }> = {
  imported: { icon: CircleCheck, tone: 'muted', key: 'statusImported' },
  already_imported: { icon: CircleCheck, tone: 'muted', key: 'statusAlreadyImported' },
  replaced: { icon: CircleCheck, tone: 'muted', key: 'statusReplaced' },
  skipped_conflict: { icon: AlertTriangle, tone: 'warning', key: 'statusConflict' },
  failed: { icon: CircleX, tone: 'error', key: 'statusFailed' },
}

function InventoryStatus({
  bound,
  itemResult,
}: {
  bound: boolean
  itemResult: ImportItemResult | undefined
}) {
  const { t } = useLocale()
  if (!itemResult) {
    return bound ? (
      <StatusLabel icon={CircleCheck} tone="muted">
        {t('statusImported')}
      </StatusLabel>
    ) : (
      <StatusLabel icon={CircleDashed} tone="muted">
        {t('statusAvailable')}
      </StatusLabel>
    )
  }
  const mark = IMPORT_MARK[itemResult.status]
  return (
    <div className="space-y-1">
      {mark ? (
        <StatusLabel icon={mark.icon} tone={mark.tone}>
          {t(mark.key)}
        </StatusLabel>
      ) : (
        <StatusLabel icon={CircleDashed} tone="muted">
          {itemResult.status}
        </StatusLabel>
      )}
      {itemResult.slug && (
        <Link
          to={resourcePath('/skills', itemResult.skill_id, itemResult.slug)}
          className="block text-[length:var(--tone-text-xs)] text-[var(--tone-ink-muted)] underline underline-offset-2 hover:text-[var(--tone-ink)]"
        >
          {t('linkViewSlug', { slug: itemResult.slug })}
        </Link>
      )}
      {itemResult.message && (
        <span className="block text-[length:var(--tone-text-xs)] text-[var(--tone-ink-muted)]">{itemResult.message}</span>
      )}
    </div>
  )
}

interface SourceInventoryTableProps {
  entries: SourceEntry[]
  boundSkillMap: Map<string, Skill>
  importResult: ImportResponse | null
  selectedDirs: string[]
  setSelectedDirs: (dirs: string[]) => void
  slugOverrides: Record<string, string>
  onSlugOverrideChange: (dir: string, value: string) => void
  available: boolean
  importing: boolean
}

export function SourceInventoryTable({
  entries,
  boundSkillMap,
  importResult,
  selectedDirs,
  setSelectedDirs,
  slugOverrides,
  onSlugOverrideChange,
  available,
  importing,
}: SourceInventoryTableProps) {
  const { t } = useLocale()

  const resultItemMap = new Map<string, ImportItemResult>()
  if (importResult) {
    for (const item of importResult.items) {
      resultItemMap.set(item.relative_dir, item)
    }
  }

  const pageDirs = entries.map((e) => e.relative_dir)
  const selectedSet = new Set(selectedDirs)
  const selectedOnPage = pageDirs.filter((dir) => selectedSet.has(dir)).length
  const allSelectedOnPage = pageDirs.length > 0 && selectedOnPage === pageDirs.length

  const toggleDir = (dir: string, checked: boolean) => {
    setSelectedDirs(checked ? [...selectedDirs, dir] : selectedDirs.filter((d) => d !== dir))
  }

  const toggleSelectPage = (checked: boolean) => {
    setSelectedDirs(
      checked
        ? Array.from(new Set([...selectedDirs, ...pageDirs]))
        : selectedDirs.filter((dir) => !pageDirs.includes(dir)),
    )
  }

  const disabled = importing || !available

  // The selection column stays pinned while the table scrolls sideways, so its cells need opaque fills.
  return (
    <ToneTable wrapperClassName="overflow-x-auto" className="min-w-[800px]" aria-label={t('captionSourceInventory')}>
      <ToneTableCaption className="sr-only">{t('captionSourceInventory')}</ToneTableCaption>
      <ToneTableHeader>
        <ToneTableRow>
          <ToneTableHead className="sticky left-0 z-20 w-10 border-e border-[var(--tone-border-subtle)] bg-[var(--tone-bg-surface)]">
            <ToneCheckbox
              size="sm"
              checked={allSelectedOnPage ? true : selectedOnPage > 0 ? 'indeterminate' : false}
              onCheckedChange={toggleSelectPage}
              aria-label={t('ariaSelectPageInventory', { count: entries.length })}
              disabled={disabled}
            />
          </ToneTableHead>
          <ToneTableHead>{t('navSkills')}</ToneTableHead>
          <ToneTableHead>{t('colSlugOverride')}</ToneTableHead>
          <ToneTableHead>{t('colStatus')}</ToneTableHead>
          <ToneTableHead>{t('colDescription')}</ToneTableHead>
        </ToneTableRow>
      </ToneTableHeader>
      <ToneTableBody>
        {entries.map((e) => {
          const boundSkill = boundSkillMap.get(e.relative_dir)
          const itemResult = resultItemMap.get(e.relative_dir)
          return (
            <ToneTableRow key={e.relative_dir}>
              <ToneTableCell className="sticky left-0 z-10 border-e border-[var(--tone-border-subtle)] bg-[var(--tone-bg-card)]">
                <ToneCheckbox
                  size="sm"
                  name={e.relative_dir}
                  checked={selectedSet.has(e.relative_dir)}
                  onCheckedChange={(checked) => toggleDir(e.relative_dir, checked)}
                  aria-label={t('ariaSelectItem', { name: e.name })}
                  disabled={disabled}
                />
              </ToneTableCell>
              <ToneTableCell className="font-medium text-[var(--tone-ink)]">
                {boundSkill ? (
                  <Link
                    to={resourcePath('/skills', boundSkill.id, boundSkill.slug)}
                    className="underline-offset-2 hover:underline"
                  >
                    {e.name}
                  </Link>
                ) : (
                  e.name
                )}
                <div className="mt-0.5 font-mono text-[length:var(--tone-text-xs)] font-normal text-[var(--tone-ink-muted)]">
                  {e.relative_dir}
                </div>
              </ToneTableCell>
              <ToneTableCell>
                <SlugOverrideDialog
                  name={e.name}
                  relativeDir={e.relative_dir}
                  value={slugOverrides[e.relative_dir] || ''}
                  disabled={disabled}
                  onSave={(value) => onSlugOverrideChange(e.relative_dir, value)}
                />
              </ToneTableCell>
              <ToneTableCell>
                <InventoryStatus bound={!!boundSkill} itemResult={itemResult} />
              </ToneTableCell>
              <ToneTableCell className="text-[var(--tone-ink-muted)]">{truncate(e.description)}</ToneTableCell>
            </ToneTableRow>
          )
        })}
      </ToneTableBody>
    </ToneTable>
  )
}
