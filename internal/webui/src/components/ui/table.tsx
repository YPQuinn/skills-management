"use client";
/* @tone-ui-primitive */

import { ArrowUp, ArrowUpDown } from "lucide-react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { TONE_ICON_STROKE } from "@/components/ui/icons";

export type ToneTableDensity = "compact" | "default" | "spacious";
export type ToneTableSortDirection = "asc" | "desc" | null;

interface ToneTableContextValue {
  density: ToneTableDensity;
  stickyHeader: boolean;
}

const ToneTableContext = React.createContext<ToneTableContextValue>({
  density: "default",
  stickyHeader: false,
});

export interface ToneTableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  wrapperClassName?: string;
  bordered?: boolean;
  density?: ToneTableDensity;
  stickyHeader?: boolean;
}

/**
 * Semantic HTML table primitives with configurable density (`compact | default | spacious`),
 * sticky header, sortable header helpers, horizontal hairline dividers, and tabular numerals.
 */
export const ToneTable = React.forwardRef<HTMLTableElement, ToneTableProps>(function ToneTable(
  {
    wrapperClassName = "",
    bordered = true,
    density = "default",
    stickyHeader = false,
    className = "",
    style,
    ...rest
  },
  ref
) {
  const ctxValue = React.useMemo<ToneTableContextValue>(
    () => ({ density, stickyHeader }),
    [density, stickyHeader]
  );

  return (
    <ToneTableContext.Provider value={ctxValue}>
      <div
        data-slot={bordered ? "card" : undefined}
        className={toneCn(
          "tone-scrollbar relative w-full min-w-0 overflow-x-auto",
          stickyHeader && "overflow-y-auto",
          bordered ? "tone-card overflow-hidden" : "bg-[var(--tone-bg-surface)]",
          wrapperClassName
        )}
      >
        <table
          ref={ref}
          style={{ fontFamily: "var(--tone-font-sans)", ...style }}
          className={toneCn(
            "tone-tabular w-full caption-bottom border-collapse text-left text-[length:var(--tone-text-caption)] text-[var(--tone-ink)]",
            className
          )}
          {...rest}
        />
      </div>
    </ToneTableContext.Provider>
  );
});

ToneTable.displayName = "ToneTable";

export const ToneTableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(function ToneTableHeader({ className = "", ...rest }, ref) {
  const { stickyHeader } = React.useContext(ToneTableContext);
  return (
    <thead
      ref={ref}
      className={toneCn(
        "border-b border-[var(--tone-border)] bg-[var(--tone-bg-subtle)] [&_tr]:border-b-0",
        stickyHeader && "sticky top-0 z-10 shadow-[inset_0_-1px_0_var(--tone-border)]",
        className
      )}
      {...rest}
    />
  );
});

ToneTableHeader.displayName = "ToneTableHeader";

export const ToneTableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(function ToneTableBody({ className = "", ...rest }, ref) {
  return (
    <tbody
      ref={ref}
      className={toneCn("divide-y divide-[var(--tone-border-subtle)]", className)}
      {...rest}
    />
  );
});

ToneTableBody.displayName = "ToneTableBody";

export const ToneTableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(function ToneTableFooter({ className = "", ...rest }, ref) {
  return (
    <tfoot
      ref={ref}
      className={toneCn(
        "border-t border-[var(--tone-border)] bg-[var(--tone-bg-subtle)] font-medium text-[var(--tone-ink)]",
        className
      )}
      {...rest}
    />
  );
});

ToneTableFooter.displayName = "ToneTableFooter";

export const ToneTableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(function ToneTableRow({ className = "", ...rest }, ref) {
  return (
    <tr
      ref={ref}
      className={toneCn(
        "transition-colors duration-[var(--tone-dur-instant)] hover:bg-[var(--tone-bg-hover)] data-[state=selected]:bg-[var(--tone-bg-selected)]",
        className
      )}
      {...rest}
    />
  );
});

ToneTableRow.displayName = "ToneTableRow";

export interface ToneTableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  sortable?: boolean;
  sortDirection?: ToneTableSortDirection;
  onSort?: () => void;
}

export const ToneTableHead = React.forwardRef<HTMLTableCellElement, ToneTableHeadProps>(
  function ToneTableHead(
    { sortable = false, sortDirection = null, onSort, className = "", children, ...rest },
    ref
  ) {
    const { density } = React.useContext(ToneTableContext);
    const padClass =
      density === "compact" ? "px-3 py-2" : density === "spacious" ? "px-4 py-3" : "px-3.5 py-2.5";

    const ariaSort = sortable
      ? sortDirection === "asc"
        ? "ascending"
        : sortDirection === "desc"
          ? "descending"
          : "none"
      : rest["aria-sort"];

    return (
      <th
        ref={ref}
        aria-sort={ariaSort}
        className={toneCn(
          padClass,
          "text-left align-middle text-[length:var(--tone-text-sm)] font-medium whitespace-nowrap text-[var(--tone-ink-secondary)]",
          className
        )}
        {...rest}
      >
        {sortable ? (
          <button
            type="button"
            onClick={onSort}
            className="tone-focus inline-flex cursor-pointer items-center gap-1 rounded-[var(--tone-radius-sm)] text-inherit transition-colors hover:text-[var(--tone-ink)]"
          >
            <span>{children}</span>
            {sortDirection === "asc" || sortDirection === "desc" ? (
              <ArrowUp
                size={12}
                strokeWidth={TONE_ICON_STROKE}
                absoluteStrokeWidth
                className={toneCn(
                  "transition-transform duration-[var(--tone-dur-micro)] ease-[var(--tone-ease-out)]",
                  sortDirection === "desc" && "rotate-180"
                )}
              />
            ) : (
              <ArrowUpDown
                size={12}
                strokeWidth={TONE_ICON_STROKE}
                absoluteStrokeWidth
                className="text-[var(--tone-ink-muted)]"
              />
            )}
          </button>
        ) : (
          children
        )}
      </th>
    );
  }
);

ToneTableHead.displayName = "ToneTableHead";

export const ToneTableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(function ToneTableCell({ className = "", ...rest }, ref) {
  const { density } = React.useContext(ToneTableContext);
  const padClass =
    density === "compact"
      ? "px-3 py-1.5"
      : density === "spacious"
        ? "px-4 py-3.5"
        : "px-3.5 py-[var(--tone-row-py)]";

  return (
    <td
      ref={ref}
      className={toneCn(padClass, "align-middle text-[var(--tone-ink-secondary)]", className)}
      {...rest}
    />
  );
});

ToneTableCell.displayName = "ToneTableCell";

export const ToneTableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(function ToneTableCaption({ className = "", ...rest }, ref) {
  return (
    <caption
      ref={ref}
      className={toneCn(
        "py-2.5 text-center text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]",
        className
      )}
      {...rest}
    />
  );
});

ToneTableCaption.displayName = "ToneTableCaption";

export const Table = ToneTable;
export const TableHeader = ToneTableHeader;
export const TableBody = ToneTableBody;
export const TableFooter = ToneTableFooter;
export const TableRow = ToneTableRow;
export const TableHead = ToneTableHead;
export const TableCell = ToneTableCell;
export const TableCaption = ToneTableCaption;
export type TableProps = ToneTableProps;
export type TableDensity = ToneTableDensity;
export type TableSortDirection = ToneTableSortDirection;
export type TableHeadProps = ToneTableHeadProps;
