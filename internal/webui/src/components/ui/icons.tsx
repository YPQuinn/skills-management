"use client";

/* @tone-ui-primitive */

import { toneCn } from "@/lib/tone-cn";
import {
  TONE_EASE_OUT,
  TONE_SPRING_GENTLE,
  TONE_SPRING_SNAPPY,
  TONE_SPRING_TACTILE,
} from "@/lib/tone-motion";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Cpu,
  Info,
  SlidersHorizontal,
  XCircle,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion as useMotionReducedMotion } from "motion/react";
import * as React from "react";

/* ==========================================================================
 * 0.2 Animated SVG Icon Suite (24 lucide-animated-grade Micro-Interaction Icons)
 * ========================================================================== */

export interface ToneAnimatedIconProps {
  size?: number;
  strokeWidth?: number;
  absoluteStrokeWidth?: boolean;
  active?: boolean;
  hovered?: boolean;
  className?: string;
}

export const TONE_ICON_STROKE = 1.5;

export const TONE_ICON_SIZES = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 20,
  xl: 24,
} as const;

export type ToneIconSize = keyof typeof TONE_ICON_SIZES;
export type ToneIconWeight = "outline" | "duotone" | "filled";

export interface ToneNativeIconEntry {
  web: string;
  sfSymbol: string;
  materialSymbol: string;
}

export const TONE_NATIVE_ICON_MAP = {
  search: { web: "Search", sfSymbol: "magnifyingglass", materialSymbol: "search" },
  bell: { web: "Bell", sfSymbol: "bell", materialSymbol: "notifications" },
  trash: { web: "Trash2", sfSymbol: "trash", materialSymbol: "delete" },
  send: { web: "Send", sfSymbol: "paperplane", materialSymbol: "send" },
  settings: { web: "Settings", sfSymbol: "gearshape", materialSymbol: "settings" },
  refresh: { web: "RefreshCw", sfSymbol: "arrow.clockwise", materialSymbol: "refresh" },
  check: { web: "Check", sfSymbol: "checkmark", materialSymbol: "check" },
  copy: { web: "Copy", sfSymbol: "doc.on.doc", materialSymbol: "content_copy" },
  sparkles: { web: "Sparkles", sfSymbol: "sparkles", materialSymbol: "auto_awesome" },
  "sun-moon": { web: "SunMoon", sfSymbol: "circle.lefthalf.filled", materialSymbol: "contrast" },
  lock: { web: "Lock", sfSymbol: "lock", materialSymbol: "lock" },
  menu: { web: "Menu", sfSymbol: "line.3.horizontal", materialSymbol: "menu" },
  heart: { web: "Heart", sfSymbol: "heart", materialSymbol: "favorite" },
  bookmark: { web: "Bookmark", sfSymbol: "bookmark", materialSymbol: "bookmark" },
  folder: { web: "Folder", sfSymbol: "folder", materialSymbol: "folder" },
  terminal: { web: "Terminal", sfSymbol: "terminal", materialSymbol: "terminal" },
  download: { web: "Download", sfSymbol: "arrow.down.to.line", materialSymbol: "download" },
  upload: { web: "Upload", sfSymbol: "arrow.up.to.line", materialSymbol: "upload" },
  eye: { web: "Eye", sfSymbol: "eye", materialSymbol: "visibility" },
  zap: { web: "Zap", sfSymbol: "bolt", materialSymbol: "bolt" },
  shield: { web: "ShieldCheck", sfSymbol: "checkmark.shield", materialSymbol: "verified_user" },
  plus: { web: "Plus", sfSymbol: "plus", materialSymbol: "add" },
  "arrow-right": { web: "ArrowRight", sfSymbol: "arrow.right", materialSymbol: "arrow_forward" },
  layers: { web: "Layers", sfSymbol: "square.3.layers.3d", materialSymbol: "layers" },
  close: { web: "X", sfSymbol: "xmark", materialSymbol: "close" },
  "chevron-down": { web: "ChevronDown", sfSymbol: "chevron.down", materialSymbol: "expand_more" },
  "chevron-right": {
    web: "ChevronRight",
    sfSymbol: "chevron.right",
    materialSymbol: "chevron_right",
  },
  info: { web: "Info", sfSymbol: "info.circle", materialSymbol: "info" },
  warning: {
    web: "AlertTriangle",
    sfSymbol: "exclamationmark.triangle",
    materialSymbol: "warning",
  },
  error: { web: "AlertCircle", sfSymbol: "xmark.circle", materialSymbol: "error" },
  success: { web: "CheckCircle2", sfSymbol: "checkmark.circle", materialSymbol: "check_circle" },
  calendar: { web: "Calendar", sfSymbol: "calendar", materialSymbol: "calendar_today" },
  cpu: { web: "Cpu", sfSymbol: "cpu", materialSymbol: "memory" },
  link: { web: "Link2", sfSymbol: "link", materialSymbol: "link" },
  pause: { web: "Pause", sfSymbol: "pause", materialSymbol: "pause" },
  clock: { web: "Clock", sfSymbol: "clock", materialSymbol: "schedule" },
  sliders: { web: "SlidersHorizontal", sfSymbol: "slider.horizontal.3", materialSymbol: "tune" },
  "arrow-up-right": {
    web: "ArrowUpRight",
    sfSymbol: "arrow.up.right",
    materialSymbol: "north_east",
  },
  "arrow-down-right": {
    web: "ArrowDownRight",
    sfSymbol: "arrow.down.right",
    materialSymbol: "south_east",
  },
  "file-text": { web: "FileText", sfSymbol: "doc.text", materialSymbol: "description" },
  plug: { web: "Plug", sfSymbol: "powerplug", materialSymbol: "extension" },
  "x-circle": { web: "XCircle", sfSymbol: "xmark.circle", materialSymbol: "cancel" },
} as const satisfies Record<string, ToneNativeIconEntry>;

export type ToneNativeIconKey = keyof typeof TONE_NATIVE_ICON_MAP;

export type ToneStatusIconTone =
  | "neutral"
  | "accent"
  | "info"
  | "success"
  | "warning"
  | "destructive"
  | "ai";

export interface ToneStatusIconSpec {
  icon: React.ComponentType<{
    size?: number;
    strokeWidth?: number;
    absoluteStrokeWidth?: boolean;
    className?: string;
    "aria-hidden"?: boolean;
  }>;
  blockIcon: React.ComponentType<{
    size?: number;
    strokeWidth?: number;
    absoluteStrokeWidth?: boolean;
    className?: string;
    "aria-hidden"?: boolean;
  }>;
  iconClass: string;
  textClass: string;
  nativeKey: ToneNativeIconKey;
}

/**
 * Single source of truth for Tone UI Iconic 1.5px Stroke semantic status icons.
 * Monochrome by default (`neutral`, `info`, `success`, `ai`); exception-only hue on `warning` & `destructive`.
 */
export const TONE_STATUS_ICON_MAP: Record<ToneStatusIconTone, ToneStatusIconSpec> = {
  neutral: {
    icon: Info,
    blockIcon: Info,
    iconClass: "text-[var(--tone-ink-muted)]",
    textClass: "text-[var(--tone-ink-secondary)]",
    nativeKey: "info",
  },
  accent: {
    icon: SlidersHorizontal,
    blockIcon: SlidersHorizontal,
    iconClass: "text-[var(--tone-accent-ink)]",
    textClass: "text-[var(--tone-ink)]",
    nativeKey: "sliders",
  },
  info: {
    icon: Info,
    blockIcon: Info,
    iconClass: "text-[var(--tone-ink-secondary)]",
    textClass: "text-[var(--tone-ink)]",
    nativeKey: "info",
  },
  success: {
    icon: Check,
    blockIcon: CheckCircle2,
    iconClass: "text-[var(--tone-ink-secondary)]",
    textClass: "text-[var(--tone-ink)]",
    nativeKey: "check",
  },
  warning: {
    icon: AlertTriangle,
    blockIcon: AlertTriangle,
    iconClass: "text-[var(--tone-warning)]",
    textClass: "text-[var(--tone-ink)]",
    nativeKey: "warning",
  },
  destructive: {
    icon: XCircle,
    blockIcon: AlertCircle,
    iconClass: "text-[var(--tone-danger)]",
    textClass: "text-[var(--tone-danger-ink)]",
    nativeKey: "x-circle",
  },
  ai: {
    icon: Cpu,
    blockIcon: Cpu,
    iconClass: "text-[var(--tone-ink-secondary)]",
    textClass: "text-[var(--tone-ink)]",
    nativeKey: "cpu",
  },
};

/**
 * Optical 1.5px linear status micro-icon replacing legacy status dots across badges, toasts, timelines, and tables.
 */
export function ToneStatusIcon({
  tone = "neutral",
  size = 13,
  block = false,
  className = "",
}: {
  tone?: ToneStatusIconTone;
  size?: number;
  block?: boolean;
  className?: string;
}) {
  const spec = TONE_STATUS_ICON_MAP[tone] ?? TONE_STATUS_ICON_MAP.neutral;
  const IconComp = block ? spec.blockIcon : spec.icon;
  return (
    <IconComp
      size={size}
      strokeWidth={TONE_ICON_STROKE}
      absoluteStrokeWidth
      aria-hidden
      className={toneCn("shrink-0", spec.iconClass, className)}
    />
  );
}

export interface ToneIconProps {
  icon: React.ComponentType<any>;
  size?: ToneIconSize | number;
  strokeWidth?: number;
  weight?: ToneIconWeight;
  absoluteStrokeWidth?: boolean;
  className?: string;
  "aria-hidden"?: boolean;
  label?: string;
}

/**
 * Unified precision icon wrapper: normalizes optical 1.5px strokes (`absoluteStrokeWidth`),
 * standardized size tokens (`xs`..`xl`), and subtle monochrome `duotone`/`filled` active states.
 */
export function ToneIcon({
  icon: Icon,
  size = "md",
  strokeWidth = TONE_ICON_STROKE,
  weight = "outline",
  absoluteStrokeWidth = true,
  className = "",
  "aria-hidden": ariaHidden,
  label,
}: ToneIconProps) {
  const px = typeof size === "number" ? size : TONE_ICON_SIZES[size];
  const fillProps =
    weight === "filled"
      ? { fill: "currentColor" }
      : weight === "duotone"
        ? { fill: "currentColor", fillOpacity: 0.14 }
        : { fill: "none" };
  return (
    <Icon
      size={px}
      strokeWidth={strokeWidth}
      absoluteStrokeWidth={absoluteStrokeWidth}
      {...fillProps}
      aria-label={label}
      role={label ? "img" : undefined}
      aria-hidden={label ? ariaHidden : (ariaHidden ?? true)}
      data-tone-icon-weight={weight !== "outline" ? weight : undefined}
      className={toneCn("shrink-0", className)}
    />
  );
}

function iconSw(size: number, sw: number, abs = true): number {
  return abs && size > 0 ? Number(((sw * 24) / size).toFixed(2)) : sw;
}

const ICON_INSTANT_TRANSITION = { duration: 0 } as const;

let iconInstantObserver: MutationObserver | null = null;
const iconInstantListeners = new Set<(instant: boolean) => void>();

function readIconInstantMotion(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-tone-motion") === "instant"
  );
}

function useIconInstantMotion(): boolean {
  const [instant, setInstant] = React.useState(false);

  React.useEffect(() => {
    if (typeof document === "undefined") return;
    setInstant(readIconInstantMotion());
    iconInstantListeners.add(setInstant);
    if (!iconInstantObserver && typeof MutationObserver !== "undefined") {
      iconInstantObserver = new MutationObserver(() => {
        const next = readIconInstantMotion();
        iconInstantListeners.forEach((fn) => fn(next));
      });
      iconInstantObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-tone-motion"],
      });
    }
    return () => {
      iconInstantListeners.delete(setInstant);
      if (iconInstantListeners.size === 0 && iconInstantObserver) {
        iconInstantObserver.disconnect();
        iconInstantObserver = null;
      }
    };
  }, []);

  return instant;
}

function useIconActive(hovered?: boolean, active?: boolean) {
  const [selfHover, setSelfHover] = React.useState(false);
  const motionReduced = Boolean(useMotionReducedMotion());
  const instant = useIconInstantMotion();
  return {
    isOn: active || hovered || selfHover,
    reduced: motionReduced || instant,
    handlers: {
      onMouseEnter: () => setSelfHover(true),
      onMouseLeave: () => setSelfHover(false),
    },
  };
}

export function ToneIconBell({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={!reduced && isOn ? { rotate: [0, -14, 12, -8, 4, 0] } : { rotate: 0 }}
      transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.55, ease: TONE_EASE_OUT }}
      style={{ originX: "50%", originY: "15%" }}
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <path
        d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"
        fill="currentColor"
        fillOpacity={active ? 0.18 : isOn ? 0.08 : 0}
      />
      <motion.path
        d="M10.3 21a1.94 1.94 0 0 0 3.4 0"
        animate={!reduced && isOn ? { x: [0, 1.4, -1.2, 0.8, 0] } : { x: 0 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.55, ease: TONE_EASE_OUT }}
      />
    </motion.svg>
  );
}

export function ToneIconTrash({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <motion.g
        animate={!reduced && isOn ? { y: -1.6, rotate: -10 } : { y: 0, rotate: 0 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_TACTILE}
        style={{ originX: "12px", originY: "6px", transformBox: "view-box" }}
      >
        <path d="M3 6h18" />
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
      </motion.g>
      <motion.g
        animate={!reduced && isOn ? { y: 0.6 } : { y: 0 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_TACTILE}
      >
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
        <line x1="10" x2="10" y1="11" y2="17" />
        <line x1="14" x2="14" y1="11" y2="17" />
      </motion.g>
    </motion.svg>
  );
}

export function ToneIconSend({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0 overflow-visible", className)}
      aria-hidden="true"
    >
      <motion.g
        animate={
          !reduced && isOn
            ? { x: [0, 2.5, 1.2], y: [0, -2.5, -1.2], scale: [1, 1.04, 1] }
            : { x: 0, y: 0, scale: 1 }
        }
        transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_TACTILE}
      >
        <path d="m22 2-7 20-4-9-9-4Z" />
        <path d="M22 2 11 13" />
      </motion.g>
    </motion.svg>
  );
}

export function ToneIconSearch({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={
        !reduced && isOn
          ? { x: [0, -1, 1.5, 0], y: [0, -1.2, 0.5, 0], scale: 1.06 }
          : { x: 0, y: 0, scale: 1 }
      }
      transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.45, ease: TONE_EASE_OUT }}
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </motion.svg>
  );
}

export function ToneIconSettings({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={{ rotate: !reduced && isOn ? 90 : 0 }}
      transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_GENTLE}
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle cx="12" cy="12" r="3" />
    </motion.svg>
  );
}

export function ToneIconRefresh({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={{ rotate: !reduced && isOn ? 180 : 0 }}
      transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_GENTLE}
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </motion.svg>
  );
}

export function ToneIconCheck({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active = true,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <motion.path
        d="M4 12.5 9.5 18 20 6.5"
        initial={reduced ? false : { pathLength: active ? 0 : 1, opacity: active ? 0 : 1 }}
        animate={{ pathLength: reduced || isOn ? 1 : 0.85, opacity: 1 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.28, ease: TONE_EASE_OUT }}
      />
    </motion.svg>
  );
}

export function ToneIconCopy({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, false);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", active && "text-[var(--tone-success)]", className)}
      aria-hidden="true"
    >
      <AnimatePresence mode="wait" initial={false}>
        {active ? (
          <motion.g
            key="checked"
            initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.7 }}
            transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.16, ease: TONE_EASE_OUT }}
            style={{ originX: "12px", originY: "12px", transformBox: "view-box" }}
          >
            <motion.path
              d="M4 12.5 9.5 18 20 6.5"
              initial={reduced ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={
                reduced ? ICON_INSTANT_TRANSITION : { duration: 0.24, ease: TONE_EASE_OUT }
              }
            />
          </motion.g>
        ) : (
          <motion.g
            key="copy"
            initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
            transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.14, ease: TONE_EASE_OUT }}
            style={{ originX: "12px", originY: "12px", transformBox: "view-box" }}
          >
            <motion.rect
              width="14"
              height="14"
              x="8"
              y="8"
              rx="2"
              ry="2"
              animate={!reduced && isOn ? { x: -1.5, y: -1.5 } : { x: 0, y: 0 }}
              transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_TACTILE}
            />
            <motion.path
              d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"
              animate={!reduced && isOn ? { x: 1.2, y: 1.2 } : { x: 0, y: 0 }}
              transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_TACTILE}
            />
          </motion.g>
        )}
      </AnimatePresence>
    </motion.svg>
  );
}

export function ToneIconSparkles({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <motion.path
        d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"
        fill="currentColor"
        fillOpacity={active ? 0.2 : isOn ? 0.1 : 0}
        animate={
          !reduced && isOn ? { scale: [1, 1.1, 1], rotate: [0, 12, 0] } : { scale: 1, rotate: 0 }
        }
        transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.45, ease: TONE_EASE_OUT }}
        style={{ originX: "12px", originY: "12px", transformBox: "view-box" }}
      />
      <motion.path
        d="M20 3v4M22 5h-4"
        animate={
          !reduced && isOn
            ? { scale: [1, 1.35, 1], opacity: [1, 0.5, 1] }
            : { scale: 1, opacity: 1 }
        }
        transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.45, delay: 0.06 }}
        style={{ originX: "20px", originY: "5px", transformBox: "view-box" }}
      />
    </motion.svg>
  );
}

export function ToneIconSunMoon({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={{ rotate: !reduced && isOn ? 45 : 0 }}
      transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_GENTLE}
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <motion.g
        animate={{ opacity: isOn ? 0.55 : 1, scale: !reduced && isOn ? 0.88 : 1 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_SNAPPY}
        style={{ originX: "12px", originY: "12px", transformBox: "view-box" }}
      >
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </motion.g>
    </motion.svg>
  );
}

export function ToneIconLock({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <motion.path
        d="M7 11V7a5 5 0 0 1 10 0v4"
        animate={!reduced && isOn ? { y: -2.2 } : { y: 0 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_TACTILE}
      />
    </motion.svg>
  );
}

export function ToneIconMenu({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  const morphOn = reduced ? Boolean(active) : isOn;
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <motion.path
        d="M4 6 L20 6"
        animate={{ d: morphOn ? "M6 6 L18 18" : "M4 6 L20 6" }}
        transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_SNAPPY}
      />
      <motion.path
        d="M4 12 L20 12"
        animate={morphOn ? { opacity: 0, scaleX: 0.2 } : { opacity: 1, scaleX: 1 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.14 }}
        style={{ originX: "12px", originY: "12px", transformBox: "view-box" }}
      />
      <motion.path
        d="M4 18 L20 18"
        animate={{ d: morphOn ? "M6 18 L18 6" : "M4 18 L20 18" }}
        transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_SNAPPY}
      />
    </motion.svg>
  );
}

export function ToneIconHeart({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={!reduced && isOn ? { scale: [1, 1.2, 0.94, 1.06, 1] } : { scale: 1 }}
      transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.42, ease: TONE_EASE_OUT }}
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <path
        d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
        fill="currentColor"
        fillOpacity={active ? 1 : isOn ? 0.14 : 0}
      />
    </motion.svg>
  );
}

export function ToneIconBookmark({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={
        !reduced && isOn ? { scaleY: [1, 1.16, 0.95, 1], y: [0, -1, 0] } : { scaleY: 1, y: 0 }
      }
      transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.36, ease: TONE_EASE_OUT }}
      style={{ originY: "0%" }}
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <path
        d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"
        fill="currentColor"
        fillOpacity={active ? 1 : isOn ? 0.14 : 0}
      />
    </motion.svg>
  );
}

export function ToneIconFolder({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <path
        d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"
        fill="currentColor"
        fillOpacity={active ? 0.14 : isOn ? 0.07 : 0}
      />
      <motion.path
        d="M2 10h20"
        animate={
          !reduced && isOn ? { y: 1.5, opacity: 0.85 } : { y: 0, opacity: isOn ? 0.85 : 0.35 }
        }
        transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_TACTILE}
      />
    </motion.svg>
  );
}

export function ToneIconTerminal({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <motion.polyline
        points="4 17 10 11 4 5"
        animate={!reduced && isOn ? { x: [0, 2, 0] } : { x: 0 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.35, ease: TONE_EASE_OUT }}
      />
      <motion.line
        x1="12"
        x2="20"
        y1="19"
        y2="19"
        animate={!reduced && isOn ? { opacity: [1, 0.2, 1] } : { opacity: 1 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.5 }}
      />
    </motion.svg>
  );
}

export function ToneIconDownload({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <motion.g
        animate={!reduced && isOn ? { y: 2.2 } : { y: 0 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_TACTILE}
      >
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" x2="12" y1="15" y2="3" />
      </motion.g>
    </motion.svg>
  );
}

export function ToneIconUpload({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <motion.g
        animate={!reduced && isOn ? { y: -2.4 } : { y: 0 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_TACTILE}
      >
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" x2="12" y1="3" y2="15" />
      </motion.g>
    </motion.svg>
  );
}

export function ToneIconEye({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <motion.path
        d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"
        animate={!reduced && isOn ? { scaleY: [1, 0.25, 1] } : { scaleY: 1 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.34, ease: TONE_EASE_OUT }}
        style={{ originX: "12px", originY: "12px", transformBox: "view-box" }}
      />
      <motion.circle
        cx="12"
        cy="12"
        r="3"
        animate={!reduced && isOn ? { scale: [1, 0.5, 1] } : { scale: 1 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.34, ease: TONE_EASE_OUT }}
      />
    </motion.svg>
  );
}

export function ToneIconZap({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={
        !reduced && isOn
          ? { scale: [1, 1.15, 0.96, 1], rotate: [0, -6, 3, 0] }
          : { scale: 1, rotate: 0 }
      }
      transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.38, ease: TONE_EASE_OUT }}
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <polygon
        points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"
        fill="currentColor"
        fillOpacity={active ? 1 : isOn ? 0.14 : 0}
      />
    </motion.svg>
  );
}

export function ToneIconShield({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <path
        d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"
        fill="currentColor"
        fillOpacity={active ? 0.16 : isOn ? 0.08 : 0}
      />
      <motion.path
        d="m9 12 2 2 4-4"
        animate={
          !reduced && isOn
            ? { pathLength: [0, 1], opacity: [0.3, 1] }
            : { pathLength: 1, opacity: 1 }
        }
        transition={reduced ? ICON_INSTANT_TRANSITION : { duration: 0.34, ease: TONE_EASE_OUT }}
      />
    </motion.svg>
  );
}

export function ToneIconPlus({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={{ rotate: active ? 45 : !reduced && isOn ? 90 : 0 }}
      transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_SNAPPY}
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </motion.svg>
  );
}

export function ToneIconArrowRight({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <motion.g
        animate={!reduced && isOn ? { x: 2.5 } : { x: 0 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_TACTILE}
      >
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </motion.g>
    </motion.svg>
  );
}

export function ToneIconLayers({
  size = 16,
  strokeWidth = TONE_ICON_STROKE,
  absoluteStrokeWidth: abs = true,
  active,
  hovered,
  className = "",
}: ToneAnimatedIconProps) {
  const { isOn, reduced, handlers } = useIconActive(hovered, active);
  return (
    <motion.svg
      {...handlers}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={iconSw(size, strokeWidth, abs)}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={toneCn("shrink-0", className)}
      aria-hidden="true"
    >
      <motion.polygon
        points="12 2 2 7 12 12 22 7 12 2"
        fill="currentColor"
        fillOpacity={active ? 0.18 : isOn ? 0.09 : 0}
        animate={!reduced && isOn ? { y: -1.4 } : { y: 0 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_TACTILE}
      />
      <polyline points="2 12 12 17 22 12" />
      <motion.polyline
        points="2 17 12 22 22 17"
        animate={!reduced && isOn ? { y: 1.4 } : { y: 0 }}
        transition={reduced ? ICON_INSTANT_TRANSITION : TONE_SPRING_TACTILE}
      />
    </motion.svg>
  );
}

export type ToneAnimatedIconName =
  | "bell"
  | "trash"
  | "send"
  | "search"
  | "settings"
  | "refresh"
  | "copy"
  | "check"
  | "sparkles"
  | "sun-moon"
  | "lock"
  | "menu"
  | "heart"
  | "bookmark"
  | "folder"
  | "terminal"
  | "download"
  | "upload"
  | "eye"
  | "zap"
  | "shield"
  | "plus"
  | "arrow-right"
  | "layers";

export const TONE_ANIMATED_ICONS: ReadonlyArray<{
  name: ToneAnimatedIconName;
  labelZh: string;
  labelEn: string;
  component: React.ComponentType<ToneAnimatedIconProps>;
}> = [
  { name: "bell", labelZh: "通知摇铃", labelEn: "Bell", component: ToneIconBell },
  { name: "send", labelZh: "纸飞机发送", labelEn: "Send", component: ToneIconSend },
  { name: "search", labelZh: "放大镜探索", labelEn: "Search", component: ToneIconSearch },
  { name: "settings", labelZh: "阻尼齿轮", labelEn: "Settings", component: ToneIconSettings },
  { name: "refresh", labelZh: "弹簧刷新", labelEn: "Refresh", component: ToneIconRefresh },
  { name: "copy", labelZh: "复制画勾", labelEn: "Copy", component: ToneIconCopy },
  { name: "check", labelZh: "路径画勾", labelEn: "Check", component: ToneIconCheck },
  { name: "trash", labelZh: "掀盖删除", labelEn: "Trash", component: ToneIconTrash },
  { name: "sparkles", labelZh: "AI 星光", labelEn: "Sparkles", component: ToneIconSparkles },
  { name: "sun-moon", labelZh: "明暗切换", labelEn: "SunMoon", component: ToneIconSunMoon },
  { name: "lock", labelZh: "弹开锁扣", labelEn: "Lock", component: ToneIconLock },
  { name: "menu", labelZh: "菜单变形", labelEn: "Menu", component: ToneIconMenu },
  { name: "heart", labelZh: "心动收藏", labelEn: "Heart", component: ToneIconHeart },
  { name: "bookmark", labelZh: "书签弹落", labelEn: "Bookmark", component: ToneIconBookmark },
  { name: "folder", labelZh: "目录翻页", labelEn: "Folder", component: ToneIconFolder },
  { name: "terminal", labelZh: "终端命令", labelEn: "Terminal", component: ToneIconTerminal },
  { name: "download", labelZh: "落盘下载", labelEn: "Download", component: ToneIconDownload },
  { name: "upload", labelZh: "轻升上传", labelEn: "Upload", component: ToneIconUpload },
  { name: "eye", labelZh: "轻眨可见", labelEn: "Eye", component: ToneIconEye },
  { name: "zap", labelZh: "疾速闪电", labelEn: "Zap", component: ToneIconZap },
  { name: "shield", labelZh: "安全护盾", labelEn: "Shield", component: ToneIconShield },
  { name: "plus", labelZh: "旋转加号", labelEn: "Plus", component: ToneIconPlus },
  {
    name: "arrow-right",
    labelZh: "轻推前行",
    labelEn: "ArrowRight",
    component: ToneIconArrowRight,
  },
  { name: "layers", labelZh: "图层呼吸", labelEn: "Layers", component: ToneIconLayers },
];

export function ToneAnimatedIcon({
  name,
  ...props
}: ToneAnimatedIconProps & { name: ToneAnimatedIconName }) {
  const found = TONE_ANIMATED_ICONS.find((i) => i.name === name);
  const Comp = found?.component ?? ToneIconSparkles;
  return <Comp {...props} />;
}
