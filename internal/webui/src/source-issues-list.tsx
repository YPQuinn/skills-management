import { ToneCallout } from '@/components/ui/callout'
import type { SourceIssue } from './source-api'
import { useLocale } from './locale-context'

export function SourceIssuesList({ issues }: { issues: SourceIssue[] }) {
  const { t } = useLocale()
  if (issues.length === 0) return null

  return (
    <ToneCallout
      tone="warning"
      title={t('alertSkippedEntriesTitle', {
        count: issues.length,
        entries: issues.length === 1 ? t('entrySingular') : t('entryPlural'),
      })}
    >
      <p>{t('descSkippedEntries')}</p>
      <ul className="mt-2 list-disc space-y-1 pl-4">
        {issues.map((i) => (
          <li key={i.relative_dir}>
            <span className="font-mono">{i.relative_dir}</span>: {i.reason}
          </li>
        ))}
      </ul>
    </ToneCallout>
  )
}
