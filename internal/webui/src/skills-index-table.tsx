import { Link } from 'react-router-dom'
import { ScrollArea } from '@appica/ui-react/scroll-area'
import { Table, TableCaption, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@appica/ui-react/table'
import { Thumbnail } from '@appica/ui-react/thumbnail'
import { Clock, Unlink, Wand } from '@appica/icons-react'
import type { Skill } from './skill-api'
import { StatusLabel } from './status-label'
import { SyncStatusBadge } from './sync-status'
import { useLocale } from './locale-context'
import { SkillIdentity } from './skill-identity'
import { RelativeTime } from './relative-time'
import { useListLinkState } from './use-list-params'
import { resourcePath } from './api'

export function SkillsIndexTable({ skills }: { skills: Skill[] }) {
  const { t } = useLocale()
  const linkState = useListLinkState()
  return (
    <ScrollArea className="w-full" orientation="horizontal">
      <div className="w-full min-w-[720px]">
        <Table>
          <TableCaption className="sr-only">{t('captionSkillStore')}</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead className="w-px whitespace-nowrap">{t('colName')}</TableHead>
              <TableHead>{t('colDescription')}</TableHead>
              <TableHead className="w-px whitespace-nowrap">{t('colSyncStatus')}</TableHead>
              <TableHead className="w-px whitespace-nowrap">{t('colSourceBinding')}</TableHead>
              <TableHead className="w-px whitespace-nowrap">{t('colUpdated')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {skills.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="w-px whitespace-nowrap">
                  <span className="flex items-center gap-2.5">
                    <Thumbnail variant="icon-soft" size="sm" shape="rounded" aria-hidden>
                      <Wand />
                    </Thumbnail>
                    <SkillIdentity
                      name={s.name}
                      slug={s.slug}
                      nameNode={
                        <Link
                          to={resourcePath('/skills', s.id, s.slug)}
                          state={linkState}
                          className="whitespace-nowrap underline decoration-border underline-offset-2 hover:decoration-foreground"
                        >
                          {s.name}
                        </Link>
                      }
                    />
                  </span>
                </TableCell>
                <TableCell className="max-w-0 text-foreground-muted">
                  <span className="line-clamp-2">{s.description}</span>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-1">
                    <SyncStatusBadge status={s.sync_status} />
                    {s.sync_stale && (
                      <StatusLabel icon={Clock} tone="warning">
                        {t('statusSyncStale')}
                      </StatusLabel>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {s.binding ? (
                    <div className="flex flex-col text-xs">
                      <Link
                        to={resourcePath('/sources', s.binding.source_id, s.binding.source_name)}
                        className="font-medium underline decoration-border underline-offset-2 hover:decoration-foreground"
                      >
                        {s.binding.source_name}
                      </Link>
                      <span className="font-mono text-foreground-muted">{s.binding.relative_dir}</span>
                    </div>
                  ) : (
                    <StatusLabel icon={Unlink} tone="muted">
                      {t('badgeUnbound')}
                    </StatusLabel>
                  )}
                </TableCell>
                <TableCell className="text-foreground-muted text-xs">
                  <RelativeTime value={s.updated_at} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </ScrollArea>
  )
}
