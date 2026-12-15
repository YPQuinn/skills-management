import { ToneTooltip } from '@/components/ui/tooltip'

export function TermTooltip({ term, tip }: { term: string; tip: string }) {
  return (
    <ToneTooltip content={tip}>
      <span
        tabIndex={0}
        className="tone-focus cursor-help rounded-[var(--tone-radius-sm)] underline decoration-dotted underline-offset-4"
      >
        {term}
      </span>
    </ToneTooltip>
  )
}
