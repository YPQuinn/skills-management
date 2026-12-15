// What a Store recovery did: the Skills it identified, the Store entries it
// skipped or kept untouched, and the state that could not be recovered.
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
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
      <h2 className="text-[length:var(--tone-text-caption)] font-semibold">{t(titleKey, { count: lines.length })}</h2>
      <ul className="space-y-0.5 font-mono text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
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
    <div className="w-full max-w-md space-y-5">
      <ToneCallout tone="success" title={t('recoverResultTitle')}>
        {t('recoverResultCount', { count: recovered.length })}
      </ToneCallout>
      <Section titleKey="recoverResultRecovered" lines={recovered.map((s) => s.slug)} />
      <Section titleKey="recoverResultSkipped" lines={(recovery.skipped ?? []).map((s) => `${s.name} · ${s.reason}`)} />
      <Section titleKey="recoverResultPreserved" lines={recovery.preserved_internal ?? []} />
      <Section titleKey="recoverResultUnrecoverable" lines={recovery.unrecoverable ?? []} />
      <ToneButton className="w-full" onClick={onContinue}>
        {t('btnGoToSkills')}
      </ToneButton>
    </div>
  )
}
