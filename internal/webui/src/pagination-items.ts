export const PAGE_SIZE = 10

export function paginate<T>(items: T[], page: number): { totalPages: number; currentPage: number; visible: T[] } {
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  return { totalPages, currentPage, visible: items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE) }
}
