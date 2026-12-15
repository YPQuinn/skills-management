"use client";

/* @tone-ui-primitive */

import * as React from "react";

export interface TonePageHeaderProps {
  /** Optional breadcrumb navigation (e.g. `<ToneBreadcrumb items={...} />`) */
  breadcrumb?: React.ReactNode;
  /** Primary page heading styled with `.tone-display-heading` */
  title: React.ReactNode;
  /** Optional concise status indicator or badge rendered next to the title */
  status?: React.ReactNode;
  /** Optional concise business metadata (counts, environment, timestamps) */
  meta?: React.ReactNode;
  /** Responsive action bar aligned right on desktop and wrapped cleanly on mobile */
  actions?: React.ReactNode;
  /** Render a hairline bottom border below the header (default `true`) */
  bordered?: boolean;
  className?: string;
}

export function TonePageHeader({
  breadcrumb,
  title,
  status,
  meta,
  actions,
  bordered = true,
  className = "",
}: TonePageHeaderProps) {
  return (
    <div
      style={{
        gap: "var(--tone-space-2)",
        paddingBottom: bordered ? "var(--tone-space-5)" : undefined,
      }}
      className={[
        "flex flex-col",
        bordered ? "border-b border-[var(--tone-border)]" : "",
        className,
      ].join(" ")}
    >
      {breadcrumb && <div className="min-w-0">{breadcrumb}</div>}

      <div
        style={{ gap: "var(--tone-space-3)" }}
        className="flex flex-col sm:flex-row sm:items-start sm:justify-between"
      >
        <div style={{ gap: "var(--tone-space-1)" }} className="flex min-w-0 flex-1 flex-col">
          <div style={{ gap: "var(--tone-gap-inline)" }} className="flex flex-wrap items-center">
            <h1
              style={{ fontSize: "var(--tone-text-2xl)" }}
              className="tone-display-heading min-w-0 text-[var(--tone-ink)]"
            >
              {title}
            </h1>
            {status && <span className="shrink-0">{status}</span>}
          </div>
          {meta && (
            <div
              style={{ fontSize: "var(--tone-text-sm)", gap: "var(--tone-space-3)" }}
              className="tone-tabular flex flex-wrap items-center text-[var(--tone-ink-muted)]"
            >
              {meta}
            </div>
          )}
        </div>

        {actions && (
          <div
            style={{ gap: "var(--tone-space-2)" }}
            className="flex shrink-0 flex-wrap items-center"
          >
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
