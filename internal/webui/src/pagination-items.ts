export const PAGE_SIZE = 10

export function paginate<T>(items: T[], page: number): { totalPages: number; currentPage: number; visible: T[] } {
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  return { totalPages, currentPage, visible: items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE) }
}

export function paginationItems(current: number, total: number): (number | 'gap')[] {
  const pages = Array.from(new Set([1, total, current - 1, current, current + 1]))
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b)
  const items: (number | 'gap')[] = []
  let previous = 0
  for (const page of pages) {
    if (page - previous > 1) items.push('gap')
    items.push(page)
    previous = page
  }
  return items
}
