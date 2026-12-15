import { Link } from 'react-router-dom'
import { Clock, Unlink } from 'lucide-react'
import {
  ToneTable,
  ToneTableBody,
  ToneTableCaption,
  ToneTableCell,
  ToneTableHead,
  ToneTableHeader,
  ToneTableRow,
} from '@/components/ui/table'
import type { Skill } from './skill-api'
import { StatusLabel } from './status-label'
import { SyncStatusBadge } from './sync-status'
import { useLocale } from './locale-context'
import { SkillGlyph, SkillIdentity } from './skill-identity'
import { RelativeTime } from './relative-time'
import { useListLinkState } from './use-list-params'
import { resourcePath } from './api'

const LINK = 'underline-offset-2 hover:underline'

export function SkillsIndexTable({ skills }: { skills: Skill[] }) {
  const { t } = useLocale()
  const linkState = useListLinkState()
  return (
    // The bordered card clips its corners; the wrapper still scrolls sideways on narrow screens.
    <ToneTable wrapperClassName="overflow-x-auto" className="min-w-[720px]">
      <ToneTableCaption className="sr-only">{t('captionSkillStore')}</ToneTableCaption>
      <ToneTableHeader>
        <ToneTableRow>
          <ToneTableHead className="w-px">{t('colName')}</ToneTableHead>
          <ToneTableHead>{t('colDescription')}</ToneTableHead>
          <ToneTableHead className="w-px">{t('colSyncStatus')}</ToneTableHead>
          <ToneTableHead className="w-px">{t('colSourceBinding')}</ToneTableHead>
          <ToneTableHead className="w-px">{t('colUpdated')}</ToneTableHead>
        </ToneTableRow>
      </ToneTableHeader>
      <ToneTableBody>
        {skills.map((s) => (
          <ToneTableRow key={s.id}>
            <ToneTableCell className="w-px whitespace-nowrap">
              <span className="flex items-center gap-2.5">
                <SkillGlyph />
                <SkillIdentity
                  name={s.name}
                  slug={s.slug}
                  nameNode={
                    <Link
                      to={resourcePath('/skills', s.id, s.slug)}
                      state={linkState}
                      className={`whitespace-nowrap font-medium text-[var(--tone-ink)] ${LINK}`}
                    >
                      {s.name}
                    </Link>
                  }
                />
              </span>
            </ToneTableCell>
            <ToneTableCell className="max-w-0">
              <span className="line-clamp-2">{s.description}</span>
            </ToneTableCell>
            <ToneTableCell>
              <div className="flex flex-wrap items-center gap-1.5">
                <SyncStatusBadge status={s.sync_status} />
                {s.sync_stale && (
                  <StatusLabel icon={Clock} tone="warning">
                    {t('statusSyncStale')}
                  </StatusLabel>
                )}
              </div>
            </ToneTableCell>
            <ToneTableCell>
              {s.binding ? (
                <div className="flex flex-col">
                  <Link
                    to={resourcePath('/sources', s.binding.source_id, s.binding.source_name)}
                    className={`whitespace-nowrap text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-ink)] ${LINK}`}
                  >
                    {s.binding.source_name}
                  </Link>
                  <span className="font-mono text-[length:var(--tone-text-xs)] text-[var(--tone-ink-muted)]">
                    {s.binding.relative_dir}
                  </span>
                </div>
              ) : (
                <StatusLabel icon={Unlink} tone="muted">
                  {t('badgeUnbound')}
                </StatusLabel>
              )}
            </ToneTableCell>
            <ToneTableCell className="whitespace-nowrap text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
              <RelativeTime value={s.updated_at} />
            </ToneTableCell>
          </ToneTableRow>
        ))}
      </ToneTableBody>
    </ToneTable>
  )
}
