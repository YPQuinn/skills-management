"use client";
/* @tone-ui-primitive */

import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { useToneLocale } from "@/lib/tone-runtime";

export type ToneSpinnerSize = "xs" | "sm" | "md" | "lg";

export interface ToneSpinnerProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: ToneSpinnerSize;
  label?: string;
  locale?: "zh" | "en";
}

const SPINNER_PX: Record<ToneSpinnerSize, number> = {
  xs: 12,
  sm: 14,
  md: 18,
  lg: 24,
};

/**
 * Lightweight precision SVG loading spinner with optical stroke calibration and bilingual status semantics.
 */
export const ToneSpinner = React.forwardRef<HTMLSpanElement, ToneSpinnerProps>(function ToneSpinner(
  { size = "md", label, locale: localeProp, className = "", style, ...rest },
  ref
) {
  const isZh = useToneLocale(localeProp) === "zh";
  const px = SPINNER_PX[size];
  const srText = label ?? (isZh ? "加载中..." : "Loading...");

  return (
    <span
      ref={ref}
      role="status"
      aria-live="polite"
      aria-label={!label ? srText : undefined}
      style={{ fontFamily: "var(--tone-font-sans)", ...style }}
      className={toneCn("inline-flex items-center gap-2 text-[var(--tone-ink-muted)]", className)}
      {...rest}
    >
      <svg
        width={px}
        height={px}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="tone-spinner shrink-0"
      >
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" opacity="0.2" />
        <path
          d="M21 12a9 9 0 0 0-9-9"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      {label ? (
        <span className="text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-ink-secondary)]">
          {label}
        </span>
      ) : (
        <span className="sr-only">{srText}</span>
      )}
    </span>
  );
});

ToneSpinner.displayName = "ToneSpinner";

export const Spinner = ToneSpinner;
export type SpinnerProps = ToneSpinnerProps;
export type SpinnerSize = ToneSpinnerSize;
