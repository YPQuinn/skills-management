"use client";

/* @tone-ui-primitive */

import { toneCn } from "@/lib/tone-cn";
import * as React from "react";

export type ToneEmptyIllustrationVariant =
  | "empty"
  | "search"
  | "error"
  | "inbox"
  | "offline"
  | "forbidden"
  | "not-found"
  | "rate-limited";

/**
 * Minimalist architectural SVG illustrations for empty, search, error, inbox, offline, forbidden, and not-found states.
 * Uses pure --tone-* semantic tokens for automatic Light/Dark parity and zero external assets.
 */
export function ToneEmptyIllustration({
  variant = "empty",
  className = "",
}: {
  variant?: ToneEmptyIllustrationVariant;
  className?: string;
}) {
  const rawId = React.useId();
  const uid = React.useMemo(() => `tone-empty-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`, [rawId]);

  if (variant === "rate-limited") {
    return (
      <svg
        viewBox="0 0 96 64"
        fill="none"
        aria-hidden="true"
        className={toneCn("h-16 w-24 shrink-0", className)}
      >
        <rect
          x="18"
          y="10"
          width="60"
          height="44"
          rx="10"
          fill="var(--tone-bg-muted)"
          stroke="var(--tone-border)"
          strokeDasharray="3 3"
        />
        <circle
          cx="48"
          cy="32"
          r="15.5"
          fill="var(--tone-bg-surface)"
          stroke="var(--tone-border-strong)"
          strokeWidth="1.5"
        />
        <path
          d="M48 16.5A15.5 15.5 0 0 1 63.5 32"
          stroke="var(--tone-warning)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="48"
          y1="32"
          x2="48"
          y2="23.5"
          stroke="var(--tone-ink)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <line
          x1="48"
          y1="32"
          x2="54.5"
          y2="35.5"
          stroke="var(--tone-ink-muted)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="48" cy="32" r="2" fill="var(--tone-ink)" />
        <circle
          cx="67.5"
          cy="18.5"
          r="3.5"
          fill="var(--tone-warning-soft)"
          stroke="var(--tone-warning)"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  if (variant === "offline") {
    return (
      <svg
        viewBox="0 0 96 64"
        fill="none"
        aria-hidden="true"
        className={toneCn("h-16 w-24 shrink-0", className)}
      >
        <rect
          x="18"
          y="10"
          width="60"
          height="44"
          rx="10"
          fill="var(--tone-bg-muted)"
          stroke="var(--tone-border)"
          strokeDasharray="3 3"
        />
        <path
          d="M32 30.5a22 22 0 0 1 32 0"
          stroke="var(--tone-border-strong)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M37.5 36.2a14.5 14.5 0 0 1 21 0"
          stroke="var(--tone-ink-muted)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M43 41.5a7.5 7.5 0 0 1 10 0"
          stroke="var(--tone-ink)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="48" cy="46" r="2" fill="var(--tone-ink)" />
        <line
          x1="33"
          y1="47"
          x2="63"
          y2="17"
          stroke="var(--tone-bg-muted)"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <line
          x1="33"
          y1="47"
          x2="63"
          y2="17"
          stroke="var(--tone-warning)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle
          cx="67"
          cy="20"
          r="3.5"
          fill="var(--tone-warning-soft)"
          stroke="var(--tone-warning)"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  if (variant === "forbidden") {
    return (
      <svg
        viewBox="0 0 96 64"
        fill="none"
        aria-hidden="true"
        className={toneCn("h-16 w-24 shrink-0", className)}
      >
        <rect
          x="16"
          y="11"
          width="64"
          height="42"
          rx="9"
          fill="var(--tone-bg-surface)"
          stroke="var(--tone-border-strong)"
        />
        <line
          x1="24"
          y1="20"
          x2="40"
          y2="20"
          stroke="var(--tone-border-strong)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="24"
          y1="26"
          x2="34"
          y2="26"
          stroke="var(--tone-border)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle
          cx="69"
          cy="20"
          r="4.5"
          fill="var(--tone-danger-soft)"
          stroke="var(--tone-danger)"
          strokeWidth="1.2"
        />
        <line
          x1="66.8"
          y1="20"
          x2="71.2"
          y2="20"
          stroke="var(--tone-danger)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M43 32v-3.5a5 5 0 0 1 10 0V32"
          stroke="var(--tone-ink)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <rect
          x="38.5"
          y="32"
          width="19"
          height="14"
          rx="4"
          fill="var(--tone-bg-muted)"
          stroke="var(--tone-ink)"
          strokeWidth="1.5"
        />
        <circle cx="48" cy="38.5" r="1.6" fill="var(--tone-ink)" />
        <line
          x1="48"
          y1="40.1"
          x2="48"
          y2="42.2"
          stroke="var(--tone-ink)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (variant === "not-found") {
    return (
      <svg
        viewBox="0 0 96 64"
        fill="none"
        aria-hidden="true"
        className={toneCn("h-16 w-24 shrink-0", className)}
      >
        <rect
          x="16"
          y="15"
          width="38"
          height="36"
          rx="7"
          fill="var(--tone-bg-muted)"
          stroke="var(--tone-border)"
          strokeDasharray="3 3"
        />
        <rect
          x="34"
          y="10"
          width="44"
          height="44"
          rx="8"
          fill="var(--tone-bg-surface)"
          stroke="var(--tone-border-strong)"
        />
        <line
          x1="42"
          y1="19"
          x2="58"
          y2="19"
          stroke="var(--tone-border-strong)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="42"
          y1="24.5"
          x2="52"
          y2="24.5"
          stroke="var(--tone-border)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="70" cy="19" r="2" fill="var(--tone-border-strong)" />
        <circle
          cx="56"
          cy="38"
          r="9.5"
          fill="var(--tone-accent-soft)"
          stroke="var(--tone-ink)"
          strokeWidth="1.4"
        />
        <path
          d="M53.6 35.6a2.5 2.5 0 0 1 4.7 1.1c0 1.5-2.3 1.8-2.3 3.2"
          stroke="var(--tone-accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="56" cy="42.4" r="1" fill="var(--tone-accent)" />
      </svg>
    );
  }

  if (variant === "search") {
    return (
      <svg
        viewBox="0 0 96 64"
        fill="none"
        aria-hidden="true"
        className={toneCn("h-16 w-24 shrink-0", className)}
      >
        <defs>
          <pattern id={`${uid}-grid`} width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.7" fill="var(--tone-border-strong)" fillOpacity="0.6" />
          </pattern>
        </defs>
        <rect
          x="8"
          y="6"
          width="80"
          height="52"
          rx="10"
          fill={`url(#${uid}-grid)`}
          opacity="0.45"
        />
        <rect
          x="14"
          y="12"
          width="48"
          height="34"
          rx="8"
          fill="var(--tone-bg-surface)"
          stroke="var(--tone-border-strong)"
        />
        <line
          x1="22"
          y1="22"
          x2="40"
          y2="22"
          stroke="var(--tone-border-strong)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="22"
          y1="29"
          x2="34"
          y2="29"
          stroke="var(--tone-border)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="22"
          y1="36"
          x2="30"
          y2="36"
          stroke="var(--tone-border)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle
          cx="58"
          cy="34"
          r="12"
          fill="var(--tone-bg-surface)"
          stroke="var(--tone-ink)"
          strokeWidth="1.5"
        />
        <circle cx="58" cy="34" r="7" fill="var(--tone-accent-soft)" />
        <circle cx="58" cy="34" r="2.2" fill="var(--tone-accent)" />
        <line
          x1="67"
          y1="43"
          x2="76"
          y2="52"
          stroke="var(--tone-ink)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (variant === "error") {
    return (
      <svg
        viewBox="0 0 96 64"
        fill="none"
        aria-hidden="true"
        className={toneCn("h-16 w-24 shrink-0", className)}
      >
        <line x1="12" y1="32" x2="84" y2="32" stroke="var(--tone-border)" strokeDasharray="3 3" />
        <rect
          x="14"
          y="21"
          width="26"
          height="22"
          rx="6"
          fill="var(--tone-bg-surface)"
          stroke="var(--tone-border-strong)"
        />
        <rect
          x="56"
          y="21"
          width="26"
          height="22"
          rx="6"
          fill="var(--tone-bg-surface)"
          stroke="var(--tone-border-strong)"
        />
        <line
          x1="21"
          y1="29"
          x2="33"
          y2="29"
          stroke="var(--tone-border-strong)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="21"
          y1="35"
          x2="29"
          y2="35"
          stroke="var(--tone-border)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="63"
          y1="29"
          x2="75"
          y2="29"
          stroke="var(--tone-border-strong)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="72" cy="36" r="2.2" fill="var(--tone-danger)" />
        <circle
          cx="48"
          cy="32"
          r="7.5"
          fill="var(--tone-bg-surface)"
          stroke="var(--tone-danger)"
          strokeWidth="1.4"
        />
        <line
          x1="50.5"
          y1="29.5"
          x2="45.5"
          y2="34.5"
          stroke="var(--tone-danger)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="45.5"
          y1="29.5"
          x2="50.5"
          y2="34.5"
          stroke="var(--tone-danger)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (variant === "inbox") {
    return (
      <svg
        viewBox="0 0 96 64"
        fill="none"
        aria-hidden="true"
        className={toneCn("h-16 w-24 shrink-0", className)}
      >
        <rect
          x="22"
          y="10"
          width="52"
          height="16"
          rx="6"
          fill="var(--tone-bg-muted)"
          stroke="var(--tone-border)"
        />
        <path
          d="M18 33L25 18H71L78 33V46C78 48.7614 75.7614 51 73 51H23C20.2386 51 18 48.7614 18 46V33Z"
          fill="var(--tone-bg-surface)"
          stroke="var(--tone-border-strong)"
          strokeLinejoin="round"
        />
        <path
          d="M18 33H35C36.6 36.8 40.5 39 48 39C55.5 39 59.4 36.8 61 33H78"
          stroke="var(--tone-ink-muted)"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="48"
          cy="25"
          r="7"
          fill="var(--tone-success-soft)"
          stroke="var(--tone-success)"
          strokeWidth="1.2"
        />
        <path
          d="M45 25.2L47.1 27.3L51.2 23"
          stroke="var(--tone-success-ink)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 96 64"
      fill="none"
      aria-hidden="true"
      className={toneCn("h-16 w-24 shrink-0", className)}
    >
      <rect
        x="22"
        y="9"
        width="52"
        height="34"
        rx="8"
        fill="var(--tone-bg-muted)"
        stroke="var(--tone-border)"
        strokeDasharray="3 3"
      />
      <rect
        x="15"
        y="18"
        width="66"
        height="36"
        rx="9"
        fill="var(--tone-bg-surface)"
        stroke="var(--tone-border-strong)"
      />
      <rect x="24" y="28" width="22" height="4" rx="2" fill="var(--tone-border-strong)" />
      <rect x="24" y="37" width="38" height="3.5" rx="1.75" fill="var(--tone-border)" />
      <rect x="24" y="44" width="24" height="3" rx="1.5" fill="var(--tone-border-subtle)" />
      <circle
        cx="69"
        cy="30"
        r="3.5"
        fill="var(--tone-accent-soft)"
        stroke="var(--tone-accent)"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function ToneEmptyState({
  ref,
  icon,
  illustration = "empty",
  title,
  description,
  action,
  secondaryAction,
  compact = false,
  className = "",
  style,
  ...rest
}: Omit<React.HTMLAttributes<HTMLDivElement>, "title"> & {
  ref?: React.Ref<HTMLDivElement>;
  icon?: React.ReactNode;
  illustration?: ToneEmptyIllustrationVariant;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      ref={ref}
      data-slot="empty-state"
      style={{ fontFamily: "var(--tone-font-sans)", ...style }}
      className={toneCn(
        "tone-empty-well flex flex-col items-center justify-center text-center",
        compact ? "px-4 py-6" : "px-6 py-10",
        className
      )}
      {...rest}
    >
      {icon ? (
        <div className="mb-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--tone-radius-md)] border border-[var(--tone-border)] bg-[var(--tone-bg-surface)] text-[var(--tone-ink-secondary)] shadow-[var(--tone-shadow-xs)]">
          {icon}
        </div>
      ) : (
        <div className="mb-3">
          <ToneEmptyIllustration variant={illustration} />
        </div>
      )}
      <div className="text-[length:var(--tone-text-base)] font-semibold tracking-[var(--tone-tracking-heading)] text-[var(--tone-ink)]">
        {title}
      </div>
      {description && (
        <div className="tone-wrap-phrase mt-1.5 max-w-sm text-[length:var(--tone-text-caption)] leading-relaxed text-[var(--tone-ink-muted)]">
          {description}
        </div>
      )}
      {(action || secondaryAction) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
