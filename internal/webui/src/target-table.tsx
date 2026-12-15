import { Link } from 'react-router-dom'
import { Badge } from '@appica/ui-react/badge'
import { Table, TableCaption, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@appica/ui-react/table'
import { ScrollArea } from '@appica/ui-react/scroll-area'
import { Thumbnail } from '@appica/ui-react/thumbnail'
import { Clock, Target } from '@appica/icons-react'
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
    <ScrollArea className="w-full" orientation="horizontal">
      <div className="min-w-[700px]">
        <Table aria-label={label}>
          <TableCaption className="sr-only">{label}</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>{t('colName')}</TableHead>
              <TableHead>{t('colAdapter')}</TableHead>
              <TableHead>{t('colScope')}</TableHead>
              <TableHead>{t('colPath')}</TableHead>
              <TableHead>{t('colLastResult')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {targets.map((target) => (
              <TableRow key={target.id}>
                <TableCell className="font-medium text-foreground-strong">
                  <span className="flex items-center gap-2.5">
                    <Thumbnail variant="icon-soft" size="sm" shape="rounded" aria-hidden>
                      <Target />
                    </Thumbnail>
                    <Link
                      to={resourcePath('/targets', target.id, target.name)}
                      state={linkState}
                      className="underline decoration-border underline-offset-2 hover:decoration-foreground"
                    >
                      {target.name}
                    </Link>
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant="soft">
                    <AgentLogo adapterKey={target.adapter} className="size-3.5" />
                    {adapterLabel(target.adapter, adapters, t)}
                  </Badge>
                </TableCell>
                <TableCell className="text-foreground-muted text-xs">
                  {scopeLabel(target.scope, t)}
                  {target.project_root ? <span className="font-mono"> ({target.project_root})</span> : null}
                </TableCell>
                <TableCell className="font-mono text-foreground-muted text-xs" title={target.path}>
                  <CopyablePath value={target.path} className="text-xs" />
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-1">
                    {target.last_result ? (
                      <StatusLabel {...outcomeMark(target.last_result)}>
                        {t(outcomeKey(target.last_result))}
                      </StatusLabel>
                    ) : (
                      <span className="text-foreground-muted text-xs">{t('distributionNever')}</span>
                    )}
                    {target.stale && (
                      <StatusLabel icon={Clock} tone="warning">
                        {t('distributionStale')}
                      </StatusLabel>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </ScrollArea>
  )
}
