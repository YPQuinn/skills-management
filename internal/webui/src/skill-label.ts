// A Skill's slug only adds information when it differs from its name.
export function distinctSlug(name: string, slug: string): string | undefined {
  return slug !== name ? slug : undefined
}

export function skillLabel(name: string, slug: string): string {
  const extra = distinctSlug(name, slug)
  return extra ? `${name} (${extra})` : name
}
