import { TonePagination } from '@/components/ui/pagination'

// One page of a long list at a time; a list that fits on one page shows none.
export function ListPagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}) {
  if (totalPages <= 1) return null
  return (
    <TonePagination
      className="max-w-full justify-end"
      page={currentPage}
      pageCount={totalPages}
      onPageChange={(page) => {
        if (page !== currentPage) onPageChange(page)
      }}
    />
  )
}
