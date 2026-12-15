import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Layers } from 'lucide-react'
import { distinctSlug } from './skill-label'
import { resourcePath } from './api'

export interface SkillCardSource {
  label: string
  href?: string
}

// The Skill mark: the same Layers glyph the main navigation uses for Skills.
export function SkillGlyph() {
  return (
    <span
      aria-hidden
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--tone-radius-sm)] bg-[var(--tone-bg-subtle)] text-[var(--tone-ink-muted)]"
    >
      <Layers size={14} strokeWidth={1.5} />
    </span>
  )
}

export function SkillIdentity({
  name,
  slug,
  nameNode,
}: {
  name: string
  slug: string
  nameNode?: ReactNode
}) {
  const extra = distinctSlug(name, slug)
  return (
    <span className="flex min-w-0 flex-col">
      {nameNode ?? <span className="truncate font-medium text-[var(--tone-ink)]">{name}</span>}
      {extra ? (
        <span className="truncate font-mono text-[length:var(--tone-text-xs)] text-[var(--tone-ink-muted)]">{extra}</span>
      ) : null}
    </span>
  )
}

export function SkillCardIdentity({
  skillId,
  name,
  slug,
  sources,
  trailing,
}: {
  skillId?: number
  name: string
  slug: string
  sources?: SkillCardSource[]
  trailing?: ReactNode
}) {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2.5">
      <SkillGlyph />
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline text-[length:var(--tone-text-caption)]">
        <Link
          to={resourcePath('/skills', skillId, slug)}
          className="truncate font-semibold text-[var(--tone-ink)] underline-offset-2 hover:underline"
        >
          {name}
        </Link>
        {sources?.map((source) => (
          <span key={`${source.href ?? ''}:${source.label}`} className="contents">
            <span className="mx-1.5 shrink-0 text-[var(--tone-ink-faint)]" aria-hidden>
              ·
            </span>
            {source.href ? (
              <Link
                to={source.href}
                className="shrink-0 text-[var(--tone-ink-muted)] underline-offset-2 hover:text-[var(--tone-ink)] hover:underline"
              >
                {source.label}
              </Link>
            ) : (
              <span className="shrink-0 text-[var(--tone-ink-muted)]">{source.label}</span>
            )}
          </span>
        ))}
        {trailing}
      </span>
    </span>
  )
}
