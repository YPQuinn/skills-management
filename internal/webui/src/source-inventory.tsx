import { useMemo, useState, type ReactNode } from 'react'
import { RefreshCw } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneCheckbox } from '@/components/ui/checkbox'
import { ToneTooltip } from '@/components/ui/tooltip'
import { SourceInventoryTable } from './source-inventory-table'
import { paginate } from './pagination-items'
import { ListPagination } from './list-pagination'
import { RelativeTime } from './relative-time'
import type { SourceEntry } from './source-api'
import type { Skill, ImportResponse } from './skill-api'
import { useLocale } from './locale-context'
import { EmptyState, SearchInput } from './page-parts'

interface SourceInventoryProps {
  inventory: SourceEntry[]
  available: boolean
  lastCheckedAt?: string
  checking: boolean
  onCheck: () => void
  boundSkillMap: Map<string, Skill>
  selectedDirs: string[]
  setSelectedDirs: (dirs: string[]) => void
  slugOverrides: Record<string, string>
  onSlugOverrideChange: (dir: string, value: string) => void
  allowLarge: boolean
  setAllowLarge: (val: boolean) => void
  importing: boolean
  importResult: ImportResponse | null
  onImport: (options: { all?: boolean }) => void
  // Synchronization is a Source action, not an Inventory one, so the page
  // hands its button and its status in rather than this module owning them.
  syncAction?: ReactNode
  syncStatus?: ReactNode
}

export function SourceInventory({
  inventory,
  available,
  lastCheckedAt,
  checking,
  onCheck,
  boundSkillMap,
  selectedDirs,
  setSelectedDirs,
  slugOverrides,
  onSlugOverrideChange,
  allowLarge,
  setAllowLarge,
  importing,
  importResult,
  onImport,
  syncAction,
  syncStatus,
}: SourceInventoryProps) {
  const { t } = useLocale()
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)

  const needle = query.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      needle === ''
        ? inventory
        : inventory.filter((e) => [e.name, e.relative_dir, e.description].some((f) => f.toLowerCase().includes(needle))),
    [inventory, needle],
  )

  const { totalPages, currentPage, visible } = paginate(filtered, page)

  const summary = importResult?.summary
  const summaryTone = summary?.failed ? 'destructive' : summary?.skipped_conflict ? 'warning' : 'success'

  const handleQueryChange = (value: string) => {
    setQuery(value)
    setPage(1)
  }

  return (
    <div className="space-y-4">
      {/* One toolbar for everything you can do to this Source: refresh what
          it offers, pull its changes into the Store, or import from it. What
          each button does, and how old its reading is, lives on hover so the
          row stays a row. */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-[length:var(--tone-text-lg)] font-semibold text-[var(--tone-ink)]">
              {t('inventoryHeading', { count: inventory.length })}
            </h2>

            <ToneTooltip
              content={
                <span>
                  {t('inventoryScopeNote')}
                  <span className="mt-1 block text-[var(--tone-ink-muted)]">
                    {t('colLastChecked')}: <RelativeTime value={lastCheckedAt} />
                  </span>
                </span>
              }
            >
              <ToneButton variant="secondary" size="sm" onClick={onCheck} loading={checking}>
                {!checking && <RefreshCw strokeWidth={1.5} aria-hidden />}
                {checking ? t('btnCheckingSource') : t('btnCheckSource')}
              </ToneButton>
            </ToneTooltip>

            {syncAction}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ToneCheckbox
              size="sm"
              label={t('labelAllowLarge')}
              checked={allowLarge}
              onCheckedChange={setAllowLarge}
              disabled={importing}
            />

            <ToneTooltip content={t('inventoryNote')}>
              <ToneButton
                variant="secondary"
                size="sm"
                disabled={selectedDirs.length === 0 || !available}
                loading={importing}
                onClick={() => onImport({ all: false })}
              >
                {t('btnImportSelected', { count: selectedDirs.length })}
              </ToneButton>
            </ToneTooltip>

            <ToneTooltip content={t('inventoryNote')}>
              <ToneButton
                size="sm"
                disabled={inventory.length === 0 || !available}
                loading={importing}
                onClick={() => onImport({ all: true })}
              >
                {t('btnImportAll')}
              </ToneButton>
            </ToneTooltip>
          </div>
        </div>

        {syncStatus}
      </div>

      {summary && (
        <ToneCallout tone={summaryTone} title={t('alertImportCompleted')}>
          {t('summaryText', {
            total: summary.total ?? 0,
            imported: summary.imported ?? 0,
            replaced: summary.replaced ?? 0,
            already_imported: summary.already_imported ?? 0,
            skipped_conflict: summary.skipped_conflict ?? 0,
            failed: summary.failed ?? 0,
          })}
        </ToneCallout>
      )}

      {inventory.length === 0 ? (
        <EmptyState title={t('emptyInventory')} />
      ) : (
        <div className="space-y-4">
          <SearchInput value={query} onChange={handleQueryChange} placeholder={t('phSearchInventory')} label={t('ariaSearchInventory')} />
          {filtered.length === 0 ? (
            <EmptyState title={t('emptyInventorySearch')} />
          ) : (
            <>
              <SourceInventoryTable
                entries={visible}
                boundSkillMap={boundSkillMap}
                importResult={importResult}
                selectedDirs={selectedDirs}
                setSelectedDirs={setSelectedDirs}
                slugOverrides={slugOverrides}
                onSlugOverrideChange={onSlugOverrideChange}
                available={available}
                importing={importing}
              />
              <ListPagination currentPage={currentPage} totalPages={totalPages} onPageChange={setPage} />
            </>
          )}
        </div>
      )}
    </div>
  )
}
