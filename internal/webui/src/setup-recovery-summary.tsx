// What a Store recovery did: the Skills it identified, the Store entries it
// skipped or kept untouched, and the state that could not be recovered.
import { Alert, AlertIcon, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Button } from '@appica/ui-react/button'
import { CircleCheck } from '@appica/icons-react'
import type { DictionaryKey } from './locale-dictionary'
import { useLocale } from './locale-context'

export interface StoreRecovery {
  state: string
  recovered: { id: number; slug: string; name: string }[] | null
  skipped: { name: string; reason: string }[] | null
  preserved_internal: string[] | null
  unrecoverable: string[] | null
}

function Section({ titleKey, lines }: { titleKey: DictionaryKey; lines: string[] }) {
  const { t } = useLocale()
  if (lines.length === 0) return null
  return (
    <section className="space-y-1">
      <h2 className="text-sm font-semibold">{t(titleKey, { count: lines.length })}</h2>
      <ul className="space-y-0.5 font-mono text-xs text-foreground-muted">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </section>
  )
}

export function SetupRecoverySummary({ recovery, onContinue }: { recovery: StoreRecovery; onContinue: () => void }) {
  const { t } = useLocale()
  const recovered = recovery.recovered ?? []
  return (
    <div className="w-full max-w-md p-6 border border-border rounded-xl shadow-sm bg-background space-y-4">
      <Alert variant="success">
        <AlertIcon>
          <CircleCheck />
        </AlertIcon>
        <AlertTitle>{t('recoverResultTitle')}</AlertTitle>
        <AlertDescription>{t('recoverResultCount', { count: recovered.length })}</AlertDescription>
      </Alert>
      <Section titleKey="recoverResultRecovered" lines={recovered.map((s) => s.slug)} />
      <Section titleKey="recoverResultSkipped" lines={(recovery.skipped ?? []).map((s) => `${s.name} · ${s.reason}`)} />
      <Section titleKey="recoverResultPreserved" lines={recovery.preserved_internal ?? []} />
      <Section titleKey="recoverResultUnrecoverable" lines={recovery.unrecoverable ?? []} />
      <Button className="w-full" onClick={onContinue}>
        {t('btnGoToSkills')}
      </Button>
    </div>
  )
}
