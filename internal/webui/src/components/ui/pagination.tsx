"use client";
/* @tone-ui-primitive */

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
} from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import type { ToneLocale } from "@/lib/tone-format";
import { TONE_ICON_STROKE } from "@/components/ui/icons";
import { TONE_SPRING_SNAPPY } from "@/lib/tone-motion";
import { useToneLocale, useToneMotionTransition } from "@/lib/tone-runtime";
import { ToneButton } from "@/components/ui/button";
import { ToneRollingNumber } from "@/components/ui/rolling-number";
import { ToneSelect } from "@/components/ui/select";

export interface TonePaginationProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  pageSize?: number;
  pageSizeOptions?: ReadonlyArray<number>;
  onPageSizeChange?: (size: number) => void;
  totalItems?: number;
  /** Render numbered page buttons with smart ellipsis (default `true`). */
  showPageNumbers?: boolean;
  /** Number of sibling pages on each side of the current page (default `1`). */
  siblingCount?: number;
  locale?: ToneLocale;
  className?: string;
}

type PageToken = number | "ellipsis-left" | "ellipsis-right";

function buildPageRange(current: number, total: number, siblings: number): PageToken[] {
  const totalSlots = siblings * 2 + 5;
  if (total <= totalSlots) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const leftSibling = Math.max(current - siblings, 1);
  const rightSibling = Math.min(current + siblings, total);
  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < total - 1;

  if (!showLeftEllipsis && showRightEllipsis) {
    const leftCount = 3 + 2 * siblings;
    const head = Array.from({ length: leftCount }, (_, idx) => idx + 1);
    return [...head, "ellipsis-right", total];
  }

  if (showLeftEllipsis && !showRightEllipsis) {
    const rightCount = 3 + 2 * siblings;
    const tail = Array.from({ length: rightCount }, (_, idx) => total - rightCount + 1 + idx);
    return [1, "ellipsis-left", ...tail];
  }

  const middle = Array.from(
    { length: rightSibling - leftSibling + 1 },
    (_, idx) => leftSibling + idx
  );
  return [1, "ellipsis-left", ...middle, "ellipsis-right", total];
}

export function TonePagination({
  page,
  pageCount,
  onPageChange,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  totalItems,
  showPageNumbers = true,
  siblingCount = 1,
  locale: localeProp,
  className = "",
}: TonePaginationProps) {
  const paginationId = React.useId();
  const springTx = useToneMotionTransition(TONE_SPRING_SNAPPY);
  const [hoveredPage, setHoveredPage] = React.useState<number | null>(null);
  const locale = useToneLocale(localeProp);
  const isZh = locale === "zh";
  const safeCount = Math.max(1, pageCount);
  const safePage = Math.min(Math.max(1, page), safeCount);
  const tokens = React.useMemo(
    () => buildPageRange(safePage, safeCount, Math.max(0, siblingCount)),
    [safePage, safeCount, siblingCount]
  );

  return (
    <nav
      aria-label={isZh ? "分页导航" : "Pagination"}
      className={toneCn(
        "flex flex-wrap items-center justify-between gap-3 text-[length:var(--tone-text-sm)] text-[var(--tone-ink-secondary)]",
        className
      )}
    >
      <div className="flex items-center gap-2.5">
        {totalItems !== undefined && (
          <span className="tone-tabular">
            {isZh ? `共 ${totalItems} 条` : `${totalItems} rows`}
          </span>
        )}
        {pageSize !== undefined && pageSizeOptions && onPageSizeChange && (
          <div className="flex items-center gap-1.5">
            <span>{isZh ? "每页" : "Rows"}</span>
            <div className="w-[68px]">
              <ToneSelect
                size="sm"
                ariaLabel={isZh ? "每页条数" : "Rows per page"}
                value={String(pageSize)}
                onValueChange={(v) => onPageSizeChange(Number(v))}
                options={pageSizeOptions.map((n) => ({ value: String(n), label: String(n) }))}
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1">
        <span
          aria-label={`${safePage} / ${safeCount}`}
          className="tone-tabular inline-flex items-center px-1.5 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-ink-secondary)]"
        >
          <ToneRollingNumber value={safePage} decimals={0} locale={locale} />
          <span>&nbsp;/ {safeCount}</span>
        </span>
        <ToneButton
          variant="ghost"
          size="icon-sm"
          disabled={safePage <= 1}
          aria-label={isZh ? "首页" : "First page"}
          onClick={() => onPageChange(1)}
          className="rounded-[var(--tone-radius-pill)] [corner-shape:round]"
        >
          <ChevronsLeft size={14} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
        </ToneButton>
        <ToneButton
          variant="ghost"
          size="icon-sm"
          disabled={safePage <= 1}
          aria-label={isZh ? "上一页" : "Previous page"}
          onClick={() => onPageChange(safePage - 1)}
          className="rounded-[var(--tone-radius-pill)] [corner-shape:round]"
        >
          <ChevronLeft size={14} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
        </ToneButton>

        {showPageNumbers && (
          <LayoutGroup id={paginationId}>
            <div
              data-tone-glass-host=""
              onMouseLeave={() => setHoveredPage(null)}
              className="relative isolate mx-0.5 inline-flex items-center gap-0.5 bg-transparent py-0.5"
            >
              {tokens.map((tok) => {
                if (typeof tok !== "number") {
                  return (
                    <span
                      key={tok}
                      aria-hidden="true"
                      className="inline-flex h-[var(--tone-control-h-sm)] w-7 items-center justify-center text-[var(--tone-ink-faint)] select-none"
                    >
                      <MoreHorizontal
                        size={13}
                        strokeWidth={TONE_ICON_STROKE}
                        absoluteStrokeWidth
                      />
                    </span>
                  );
                }
                const active = tok === safePage;
                const hovered = hoveredPage === tok && !active;
                return (
                  <button
                    key={tok}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    aria-label={isZh ? `第 ${tok} 页` : `Page ${tok}`}
                    onMouseEnter={() => setHoveredPage(tok)}
                    onClick={() => onPageChange(tok)}
                    className={toneCn(
                      "tone-focus tone-tabular relative inline-flex h-[var(--tone-control-h-sm)] min-w-[var(--tone-control-h-sm)] cursor-pointer items-center justify-center rounded-[var(--tone-radius-pill)] px-2.5 text-[length:var(--tone-text-sm)] font-medium transition-colors duration-[var(--tone-dur-micro)]",
                      active
                        ? "font-semibold text-[var(--tone-ink)]"
                        : "text-[var(--tone-ink-secondary)] hover:text-[var(--tone-ink)]"
                    )}
                  >
                    {hovered && (
                      <motion.span
                        layoutId={`${paginationId}-hover`}
                        layoutDependency={hoveredPage}
                        transition={springTx}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[var(--tone-radius-pill)] bg-[var(--tone-bg-hover)]"
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId={`${paginationId}-active`}
                        layoutDependency={safePage}
                        transition={springTx}
                        aria-hidden="true"
                        className="tone-glass-pill-active pointer-events-none absolute inset-0 rounded-[var(--tone-radius-pill)]"
                      />
                    )}
                    <span className="relative z-10">{tok}</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        )}

        <ToneButton
          variant="ghost"
          size="icon-sm"
          disabled={safePage >= safeCount}
          aria-label={isZh ? "下一页" : "Next page"}
          onClick={() => onPageChange(safePage + 1)}
          className="rounded-[var(--tone-radius-pill)] [corner-shape:round]"
        >
          <ChevronRight size={14} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
        </ToneButton>
        <ToneButton
          variant="ghost"
          size="icon-sm"
          disabled={safePage >= safeCount}
          aria-label={isZh ? "末页" : "Last page"}
          onClick={() => onPageChange(safeCount)}
          className="rounded-[var(--tone-radius-pill)] [corner-shape:round]"
        >
          <ChevronsRight size={14} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
        </ToneButton>
      </div>
    </nav>
  );
}

export const Pagination = TonePagination;
export type PaginationProps = TonePaginationProps;
