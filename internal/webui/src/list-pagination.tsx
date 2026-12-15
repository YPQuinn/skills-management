import type { MouseEvent } from 'react'
import { Pagination, PaginationList, PaginationItem, PaginationLink, PaginationEllipsis } from '@appica/ui-react/pagination'
import { ChevronLeft, ChevronRight } from '@appica/icons-react'
import { paginationItems } from './pagination-items'
import { useLocale } from './locale-context'

export function ListPagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
}) {
  const { t } = useLocale()
  if (totalPages <= 1) return null

  const goTo = (target: number) => (event: MouseEvent) => {
    event.preventDefault()
    onPageChange(Math.min(Math.max(target, 1), totalPages))
  }

  return (
    <div className="max-w-full overflow-x-auto">
      <Pagination aria-label={t('ariaPagination')}>
        <PaginationList>
          <PaginationItem>
            <PaginationLink href="#!" aria-label={t('ariaPreviousPage')} className="px-0" disabled={currentPage === 1} onClick={goTo(currentPage - 1)}>
              <ChevronLeft />
            </PaginationLink>
          </PaginationItem>
          {paginationItems(currentPage, totalPages).map((item, index) =>
            item === 'gap' ? (
              <PaginationItem key={`gap-${index}`}>
                <PaginationEllipsis />
              </PaginationItem>
            ) : item === currentPage ? (
              <PaginationItem key={`page-${item}`}>
                <PaginationLink active tabIndex={-1}>{item}</PaginationLink>
              </PaginationItem>
            ) : (
              <PaginationItem key={`page-${item}`}>
                <PaginationLink href="#!" aria-label={t('ariaGoToPage', { page: item })} onClick={goTo(item)}>
                  {item}
                </PaginationLink>
              </PaginationItem>
            ),
          )}
          <PaginationItem>
            <PaginationLink href="#!" aria-label={t('ariaNextPage')} className="px-0" disabled={currentPage === totalPages} onClick={goTo(currentPage + 1)}>
              <ChevronRight />
            </PaginationLink>
          </PaginationItem>
        </PaginationList>
      </Pagination>
    </div>
  )
}
