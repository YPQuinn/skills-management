import { useMemo, useState } from 'react'
import {
  CircleAlert,
  Circle,
  CircleX,
  Equal,
  File,
  FileDiff,
  GitCompare,
  Minus,
  Plus,
  RefreshCw,
  Search,
  TriangleAlert,
} from 'lucide-react'
import { ToneAccordion } from '@/components/ui/accordion'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneInput } from '@/components/ui/input'
import { CopyablePath } from './copyable-path'
import { PageSkeleton } from './page-parts'
import { StatusLabel, type StatusIcon, type StatusTone } from './status-label'
import { useLocale } from './locale-context'
import type { DictionaryKey } from './locale-dictionary'
import type { DiffEntry, DiffNode, DiffResult } from './sync-api'
import {
  aggregatePathDiffs,
  comparisonsAreEmpty,
  expandedDiffEntries,
  type SideState,
} from './sync-diff-paths'

type Translate = (key: DictionaryKey, params?: Record<string, string | number>) => string
type Mark = { icon: StatusIcon; tone: StatusTone }

const CHANGE_MARK: Record<string, Mark & { key: DictionaryKey }> = {
  add: { key: 'changeAdd', icon: Plus, tone: 'info' },
  delete: { key: 'changeDelete', icon: CircleX, tone: 'error' },
  content: { key: 'changeContent', icon: File, tone: 'info' },
  exec: { key: 'changeExec', icon: CircleAlert, tone: 'warning' },
  node_type: { key: 'changeNodeType', icon: TriangleAlert, tone: 'warning' },
}

const NODE_KIND_KEYS: Record<string, DictionaryKey> = {
  file: 'nodeKindFile',
  dir: 'nodeKindDir',
  symlink: 'nodeKindSymlink',
  fifo: 'nodeKindFifo',
  socket: 'nodeKindSocket',
  block_device: 'nodeKindBlockDevice',
  char_device: 'nodeKindCharDevice',
  other: 'nodeKindOther',
}

const SIDE_STATE_KEY: Record<SideState, DictionaryKey> = {
  unchanged: 'chipUnchanged',
  added: 'chipAdded',
  removed: 'chipRemoved',
  changed: 'chipChanged',
}

const SIDE_STATE_MARK: Record<SideState, Mark> = {
  unchanged: { icon: Equal, tone: 'muted' },
  added: { icon: Plus, tone: 'info' },
  removed: { icon: Minus, tone: 'error' },
  changed: { icon: FileDiff, tone: 'info' },
}

const DIFF_SIDE_KEY: Record<'upstream' | 'store' | 'source_store', DictionaryKey> = {
  upstream: 'chipUpstream',
  store: 'chipStore',
  source_store: 'diffSideSourceStore',
}

const MUTED = 'text-[var(--tone-ink-muted)]'

function UnifiedDiff({ text }: { text: string }) {
  return (
    <pre className="overflow-x-auto rounded-[var(--tone-radius-md)] bg-[var(--tone-bg-subtle)] p-3 font-mono text-[length:var(--tone-text-xs)] leading-5 text-[var(--tone-ink)]">
      {text.split('\n').map((line, index) => (
        <div
          key={index}
          className={
            line.startsWith('+') && !line.startsWith('+++')
              ? 'text-[var(--tone-success-ink)]'
              : line.startsWith('-') && !line.startsWith('---')
                ? 'text-[var(--tone-danger-ink)]'
                : undefined
          }
        >
          {line === '' ? ' ' : line}
        </div>
      ))}
    </pre>
  )
}

function DiffNodeMeta({ side, node, t }: { side: 'from' | 'to'; node: DiffNode; t: Translate }) {
  const kindKey = NODE_KIND_KEYS[node.kind]
  const parts = [kindKey ? t(kindKey) : node.kind]
  if (node.exec) parts.push(t('diffExecutable'))
  if (node.size !== undefined) parts.push(t('diffSizeBytes', { size: node.size }))
  return (
    <div>
      <div className={MUTED}>{t(side === 'from' ? 'labelFrom' : 'labelTo')}</div>
      <div className="mt-0.5 break-all font-mono text-[var(--tone-ink)]">{parts.join(' · ')}</div>
      {node.digest && <div className={`break-all font-mono ${MUTED}`}>{node.digest}</div>}
    </div>
  )
}

// One comparison side of a path: its change marks, then the unified text or,
// for binary and special nodes, the before/after metadata.
function DiffEntryView({ entry, heading, t }: { entry: DiffEntry; heading: string; t: Translate }) {
  const hasText = entry.text !== undefined && entry.text.unified !== ''
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-[var(--tone-ink)]">{heading}</span>
        {entry.changes.map((change) => {
          const def = CHANGE_MARK[change]
          return (
            <StatusLabel key={change} icon={def?.icon ?? Circle} tone={def?.tone ?? 'muted'}>
              {def ? t(def.key) : change}
            </StatusLabel>
          )
        })}
      </div>
      {hasText ? (
        <UnifiedDiff text={entry.text!.unified} />
      ) : (
        (entry.from !== undefined || entry.to !== undefined) && (
          <div className="grid gap-3 text-[length:var(--tone-text-xs)] sm:grid-cols-2">
            {entry.from ? <DiffNodeMeta side="from" node={entry.from} t={t} /> : <div className={MUTED}>{t('labelFrom')}: —</div>}
            {entry.to ? <DiffNodeMeta side="to" node={entry.to} t={t} /> : <div className={MUTED}>{t('labelTo')}: —</div>}
          </div>
        )
      )}
    </div>
  )
}

function SideMark({ side, state, t }: { side: 'upstream' | 'store'; state: SideState; t: Translate }) {
  const mark = SIDE_STATE_MARK[state]
  return (
    <StatusLabel icon={mark.icon} tone={mark.tone}>
      {t(DIFF_SIDE_KEY[side])}: {t(SIDE_STATE_KEY[state])}
    </StatusLabel>
  )
}

interface SyncDiffProps {
  diff: DiffResult | null
  loading: boolean
  error: unknown | null
  onLoad: () => void
}

// Loading a diff can reach the remote Source, so it is requested on
// purpose (the button) and the path filter only narrows what is loaded.
export function SyncDiff({ diff, loading, error, onLoad }: SyncDiffProps) {
  const { t, getErrorMessage } = useLocale()
  const [pathFilter, setPathFilter] = useState('')
  const allRows = useMemo(() => (diff ? aggregatePathDiffs(diff.comparisons) : []), [diff])
  const needle = pathFilter.trim().toLowerCase()
  const rows = needle === '' ? allRows : allRows.filter((row) => row.path.toLowerCase().includes(needle))
  const empty = diff !== null && comparisonsAreEmpty(diff.comparisons)

  return (
    <section aria-labelledby="sync-diff-heading" className="space-y-4 text-[length:var(--tone-text-caption)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="sync-diff-heading"
          className="inline-flex items-center gap-2 text-[length:var(--tone-text-base)] font-semibold text-[var(--tone-ink)]"
        >
          <GitCompare size={16} strokeWidth={1.5} className={MUTED} aria-hidden />
          {t('diffHeading')}
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          {allRows.length > 0 && (
            <ToneInput
              size="sm"
              wrapperClassName="w-full sm:w-56"
              value={pathFilter}
              onChange={(event) => setPathFilter(event.target.value)}
              onClear={() => setPathFilter('')}
              clearable
              leadingIcon={<Search size={14} strokeWidth={1.5} />}
              placeholder={t('phFilterDiffPath')}
              aria-label={t('ariaFilterDiffPath')}
            />
          )}
          <ToneButton variant="secondary" size="sm" loading={loading} onClick={onLoad}>
            <RefreshCw size={14} strokeWidth={1.5} aria-hidden />
            {diff === null ? t('btnShowDiff') : t('btnRefreshDiff')}
          </ToneButton>
        </div>
      </div>

      {error !== null && (
        <ToneCallout tone="destructive" title={t('alertDiffFailed')}>
          {getErrorMessage(error, 'errLoadingDiffFailed')}
        </ToneCallout>
      )}

      {diff === null ? (
        loading ? (
          <PageSkeleton label={t('ariaLoadingDiff')} />
        ) : null
      ) : empty ? (
        <div className={MUTED}>{t('diffEmptyAll')}</div>
      ) : rows.length === 0 ? (
        <div role="status" className={MUTED}>
          {t('emptyDiffFilter')}
        </div>
      ) : (
        <ToneAccordion
          type="multiple"
          items={rows.map((row) => ({
            id: row.path,
            title: <span className="font-mono">{row.path}</span>,
            meta: (
              <span className="flex flex-wrap items-center gap-3">
                <SideMark side="upstream" state={row.upstream} t={t} />
                <SideMark side="store" state={row.store} t={t} />
              </span>
            ),
            content: (
              <div className="space-y-4">
                <CopyablePath value={row.path} className="text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]" />
                {expandedDiffEntries(row).map((item) => (
                  <DiffEntryView
                    key={`${item.side}:${item.entry.path}:${item.entry.changes.join(',')}`}
                    entry={item.entry}
                    heading={t(DIFF_SIDE_KEY[item.side])}
                    t={t}
                  />
                ))}
              </div>
            ),
          }))}
        />
      )}
    </section>
  )
}
