"use client";
/* @tone-ui-primitive */

import { AlertTriangle, Check, Cpu, Info, SlidersHorizontal, XCircle } from "lucide-react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { TONE_ICON_STROKE } from "@/components/ui/icons";

export type ToneBadgeTone =
  | "neutral"
  | "accent"
  | "info"
  | "success"
  | "warning"
  | "destructive"
  | "ai";

export type ToneBadgeSize = "sm" | "md";

export interface ToneBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Semantic tone: monochrome by default (`neutral`, `info`, `success`, `ai`, `accent`), exception-only hue on `warning` & `destructive`. */
  tone?: ToneBadgeTone;
  size?: ToneBadgeSize;
  /**
   * Optical `1.5px` linear micro-icon replacing legacy status dots:
   * - Omit (`undefined`): semantic tones auto-render their canonical `1.5px` linear icon chromelessly; bare `neutral` renders a quiet monochrome warm-sand metadata chip.
   * - Pass a React element (e.g. `<Link2 />`, `<Clock />`, `<ToneSpinner />`): renders chromeless iconic inline with your icon.
   * - Pass `null`: forces plain text without an icon.
   */
  icon?: React.ReactNode | null;
}

type BadgeIconComponent = React.ComponentType<{
  size?: number;
  strokeWidth?: number;
  absoluteStrokeWidth?: boolean;
  className?: string;
  "aria-hidden"?: boolean;
}>;

const BADGE_SEMANTIC_META: Record<
  ToneBadgeTone,
  {
    textClass: string;
    iconClass: string;
    defaultIcon?: BadgeIconComponent;
  }
> = {
  neutral: {
    textClass: "text-[var(--tone-ink-secondary)]",
    iconClass: "text-[var(--tone-ink-muted)]",
  },
  accent: {
    textClass: "text-[var(--tone-ink)]",
    iconClass: "text-[var(--tone-accent-ink)]",
    defaultIcon: SlidersHorizontal,
  },
  info: {
    textClass: "text-[var(--tone-ink)]",
    iconClass: "text-[var(--tone-ink-secondary)]",
    defaultIcon: Info,
  },
  success: {
    textClass: "text-[var(--tone-ink)]",
    iconClass: "text-[var(--tone-ink-secondary)]",
    defaultIcon: Check,
  },
  warning: {
    textClass: "text-[var(--tone-ink)]",
    iconClass: "text-[var(--tone-warning)]",
    defaultIcon: AlertTriangle,
  },
  destructive: {
    textClass: "text-[var(--tone-danger-ink)]",
    iconClass: "text-[var(--tone-danger)]",
    defaultIcon: XCircle,
  },
  ai: {
    textClass: "text-[var(--tone-ink)]",
    iconClass: "text-[var(--tone-ink-secondary)]",
    defaultIcon: Cpu,
  },
};

export const ToneBadge = React.forwardRef<HTMLSpanElement, ToneBadgeProps>(function ToneBadge(
  { tone = "neutral", size = "sm", icon, className = "", style, children, ...rest },
  ref
) {
  const meta = BADGE_SEMANTIC_META[tone] ?? BADGE_SEMANTIC_META.neutral;
  const iconPx = size === "md" ? 14 : 13;
  const DefaultIcon = meta.defaultIcon;
  const hasExplicitIcon = icon !== undefined && icon !== null;
  const rendersDefaultIcon = icon === undefined && Boolean(DefaultIcon);
  const isIconic = tone !== "neutral" || hasExplicitIcon;

  const sizeClass =
    size === "md"
      ? "text-[length:var(--tone-text-sm)] leading-5"
      : "text-[length:var(--tone-text-xs)] leading-4";

  const surfaceClass = isIconic
    ? toneCn("gap-[5px] border-0 bg-transparent px-0 py-0", meta.textClass)
    : "gap-1 rounded-[var(--tone-radius-sm)] border border-[var(--tone-border)] bg-[var(--tone-bg-subtle)] px-2 py-0.5 text-[var(--tone-ink-secondary)]";

  return (
    <span
      ref={ref}
      data-slot="badge"
      data-tone={tone}
      data-size={size}
      data-iconic={isIconic ? "true" : undefined}
      style={{ fontFamily: "var(--tone-font-sans)", ...style }}
      className={toneCn(
        "tone-badge tone-tabular inline-flex items-center font-medium whitespace-nowrap",
        sizeClass,
        surfaceClass,
        className
      )}
      {...rest}
    >
      {hasExplicitIcon ? (
        <span
          aria-hidden="true"
          className={toneCn(
            "tone-badge-icon inline-flex shrink-0 items-center justify-center [&_svg]:h-[13px] [&_svg]:w-[13px]",
            size === "md" && "[&_svg]:h-[14px] [&_svg]:w-[14px]",
            meta.iconClass
          )}
        >
          {icon}
        </span>
      ) : rendersDefaultIcon && DefaultIcon ? (
        <span
          aria-hidden="true"
          className={toneCn(
            "tone-badge-icon inline-flex shrink-0 items-center justify-center",
            meta.iconClass
          )}
        >
          <DefaultIcon size={iconPx} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
        </span>
      ) : null}
      {children}
    </span>
  );
});

ToneBadge.displayName = "ToneBadge";

export const Badge = ToneBadge;
export type BadgeTone = ToneBadgeTone;
export type BadgeSize = ToneBadgeSize;
export type BadgeProps = ToneBadgeProps;
