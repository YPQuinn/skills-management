"use client";

import * as React from "react";
import { resolveToneTransition, type ToneMotionMode, type ToneTransition } from "@/lib/tone-motion";

const TONE_LOCALE_CONTEXT_KEY = Symbol.for("tone-ui.locale-context");
export const ToneLocaleContext: React.Context<"zh" | "en"> =
  ((globalThis as Record<PropertyKey, unknown>)[TONE_LOCALE_CONTEXT_KEY] as
    | React.Context<"zh" | "en">
    | undefined) ??
  (((globalThis as Record<PropertyKey, unknown>)[TONE_LOCALE_CONTEXT_KEY] = React.createContext<
    "zh" | "en"
  >("zh")) as React.Context<"zh" | "en">);

/**
 * Reads the active Tone UI locale from `ToneLocaleProvider` (defaults to `"zh"`),
 * with optional explicit prop override.
 */
export function useToneLocale(override?: "zh" | "en"): "zh" | "en" {
  const ctx = React.useContext(ToneLocaleContext);
  return override ?? ctx;
}

/**
 * SSR-safe isomorphic layout effect (eliminates Next.js useLayoutEffect warnings).
 */
export const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

/**
 * Canonical Tone UI responsive breakpoints (px), synced 1:1 with `tokens.css` (`--tone-bp-*`)
 * and Tailwind CSS `@theme` breakpoints.
 */
export const TONE_BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;

export type ToneBreakpointKey = keyof typeof TONE_BREAKPOINTS;

const getServerMediaQuerySnapshot = () => false;

/**
 * SSR-safe, hydration-safe CSS media query observer powered by `useSyncExternalStore`.
 * Returns `false` during SSR/hydration and reads `window.matchMedia(query).matches` synchronously
 * on client render, preventing desktop-to-mobile first-paint flicker on mobile devices.
 */
export function useToneMediaQuery(query: string): boolean {
  const subscribe = React.useCallback(
    (onStoreChange: () => void) => {
      if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
        return () => {};
      }
      const mq = window.matchMedia(query);
      if (typeof mq.addEventListener === "function") {
        mq.addEventListener("change", onStoreChange);
        return () => mq.removeEventListener("change", onStoreChange);
      }
      mq.addListener(onStoreChange);
      return () => mq.removeListener(onStoreChange);
    },
    [query]
  );

  const getSnapshot = React.useCallback(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return false;
    }
    return window.matchMedia(query).matches;
  }, [query]);

  return React.useSyncExternalStore(subscribe, getSnapshot, getServerMediaQuerySnapshot);
}

/**
 * Viewport mobile breakpoint hook. Defaults to `< 768px` (`TONE_BREAKPOINTS.md`).
 */
export function useToneIsMobile(breakpointPx: number = TONE_BREAKPOINTS.md): boolean {
  const maxWidth = Math.max(0, Math.floor(breakpointPx) - 1);
  return useToneMediaQuery(`(max-width: ${maxWidth}px)`);
}

/**
 * Container-aware responsive width observer. Tracks an element's own inline size via `ResizeObserver`
 * so complex widgets (DataTable, DataGrid, cards) can collapse to compact/card layouts when nested
 * inside narrow sidebars or drawers on wide desktop viewports.
 * Returns `false` when unmeasured (`width === 0`, e.g. SSR or jsdom).
 */
export function useToneContainerBelow(
  thresholdPx = 560,
  enabled = true
): {
  containerRef: (node: HTMLElement | null) => void;
  isCompact: boolean;
} {
  const [el, setEl] = React.useState<HTMLElement | null>(null);
  const [isCompact, setIsCompact] = React.useState(false);

  const containerRef = React.useCallback((node: HTMLElement | null) => {
    setEl(node);
  }, []);

  useIsomorphicLayoutEffect(() => {
    if (!enabled || !el) {
      setIsCompact(false);
      return;
    }
    const update = (w: number) => {
      if (w <= 0) return;
      const next = w < thresholdPx;
      setIsCompact((prev) => (prev === next ? prev : next));
    };
    update(el.getBoundingClientRect().width);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const inlineSize = entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
      update(inlineSize);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [el, enabled, thresholdPx]);

  return { containerRef, isCompact };
}

export type ToneHapticKind =
  | "selection"
  | "impact-light"
  | "impact-medium"
  | "success"
  | "warning"
  | "error";

const TONE_HAPTIC_PATTERNS: Record<ToneHapticKind, number | number[]> = {
  selection: 6,
  "impact-light": 10,
  "impact-medium": 18,
  success: [10, 40, 14],
  warning: [16, 45, 16],
  error: [22, 40, 22, 40, 28],
};

/**
 * Synchronously checks whether `<html data-tone-motion="instant">` is active.
 */
export function isToneInstantMotion(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-tone-motion") === "instant"
  );
}

/**
 * Synchronously checks whether reduced or instant motion is active (`prefers-reduced-motion: reduce`
 * or `<html data-tone-motion="instant">`).
 */
export function isToneMotionReduced(): boolean {
  if (isToneInstantMotion()) return true;
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Tactile haptic feedback helper for touch devices.
 * SSR-safe, respects `prefers-reduced-motion: reduce` & `data-tone-motion="instant"`,
 * and silently no-ops when unsupported.
 */
export function triggerToneHaptic(kind: ToneHapticKind = "selection"): void {
  if (typeof window === "undefined" || typeof navigator === "undefined") return;
  if (typeof navigator.vibrate !== "function") return;
  try {
    if (isToneMotionReduced()) return;
    navigator.vibrate(TONE_HAPTIC_PATTERNS[kind] ?? TONE_HAPTIC_PATTERNS.selection);
  } catch {
    // Ignore browser autoplay/permission restrictions on vibration API
  }
}

/* Shared singleton observer for `<html data-tone-motion="instant">` */
let toneInstantMotionObserver: MutationObserver | null = null;
const toneInstantMotionListeners = new Set<(instant: boolean) => void>();

function subscribeToneInstantMotion(listener: (instant: boolean) => void): () => void {
  if (typeof document === "undefined") return () => {};
  toneInstantMotionListeners.add(listener);
  if (!toneInstantMotionObserver && typeof MutationObserver !== "undefined") {
    toneInstantMotionObserver = new MutationObserver(() => {
      const next = isToneInstantMotion();
      toneInstantMotionListeners.forEach((fn) => fn(next));
    });
    toneInstantMotionObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-tone-motion"],
    });
  }
  return () => {
    toneInstantMotionListeners.delete(listener);
    if (toneInstantMotionListeners.size === 0 && toneInstantMotionObserver) {
      toneInstantMotionObserver.disconnect();
      toneInstantMotionObserver = null;
    }
  };
}

/**
 * SSR-safe observer for `<html data-tone-motion="instant">`.
 */
export function useToneInstantMotion(): boolean {
  const [instant, setInstant] = React.useState(false);

  React.useEffect(() => {
    setInstant(isToneInstantMotion());
    return subscribeToneInstantMotion(setInstant);
  }, []);

  return instant;
}

/**
 * Three-state SSR-safe motion mode observer:
 * - `"instant"` when `<html data-tone-motion="instant">` is active (true 0ms)
 * - `"reduced"` when OS `prefers-reduced-motion: reduce` is active (calm 120ms opacity)
 * - `"normal"` otherwise
 */
export function useToneMotionMode(): ToneMotionMode {
  const [prefersReduced, setPrefersReduced] = React.useState(false);
  const instant = useToneInstantMotion();

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReduced(mq.matches);
    update();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  if (instant) return "instant";
  if (prefersReduced) return "reduced";
  return "normal";
}

/**
 * Resolves a motion transition across `"normal"` / `"reduced"` (120ms) / `"instant"` (0ms).
 * Structurally compatible with `motion/react` `Transition` without importing `motion/react`.
 */
export function useToneMotionTransition<T extends object = ToneTransition>(
  normal: T,
  reducedOverride?: T
): T {
  const mode = useToneMotionMode();
  return resolveToneTransition(normal, mode, reducedOverride);
}

/**
 * SSR-safe reduced-motion observer: honors BOTH OS `prefers-reduced-motion: reduce`
 * (including Safari <14 `addListener` fallback) AND `<html data-tone-motion="instant">`.
 */
export function useReducedMotion(): boolean {
  return useToneMotionMode() !== "normal";
}

export function mergeRefs<T>(
  ...refs: ReadonlyArray<React.Ref<T> | undefined | null>
): React.RefCallback<T> {
  return (node: T | null) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") {
        ref(node);
      } else {
        (ref as React.MutableRefObject<T | null>).current = node;
      }
    }
  };
}

/**
 * Checks whether a keyboard event is part of an active IME composition session (CJK input safety).
 */
export function isImeComposing(e: React.KeyboardEvent<unknown> | KeyboardEvent): boolean {
  const native = "nativeEvent" in e ? e.nativeEvent : e;
  return native.isComposing || e.keyCode === 229;
}

export type ToneGlassTier = "bar" | "floating";
export type ToneGlassSurfaceLevel = ToneGlassTier | "none";

const TONE_GLASS_SURFACE_CTX_KEY = Symbol.for("tone-ui.glass-surface-context");
/**
 * Tracks whether the current subtree sits inside an elevated translucent overlay
 * (`ToneDialog`, `ToneSheet`, `TonePopover`, `ToneGlass` floating/bar) so child controls
 * adapt their surface contrast cleanly.
 */
export const ToneGlassSurfaceContext: React.Context<boolean> =
  ((globalThis as Record<PropertyKey, unknown>)[TONE_GLASS_SURFACE_CTX_KEY] as
    | React.Context<boolean>
    | undefined) ??
  (((globalThis as Record<PropertyKey, unknown>)[TONE_GLASS_SURFACE_CTX_KEY] =
    React.createContext<boolean>(false)) as React.Context<boolean>);

const TONE_GLASS_TIER_CTX_KEY = Symbol.for("tone-ui.glass-tier-context");
export const ToneGlassTierContext: React.Context<ToneGlassSurfaceLevel> =
  ((globalThis as Record<PropertyKey, unknown>)[TONE_GLASS_TIER_CTX_KEY] as
    | React.Context<ToneGlassSurfaceLevel>
    | undefined) ??
  (((globalThis as Record<PropertyKey, unknown>)[TONE_GLASS_TIER_CTX_KEY] =
    React.createContext<ToneGlassSurfaceLevel>("none")) as React.Context<ToneGlassSurfaceLevel>);

export interface ToneGlassContextState {
  tier: ToneGlassSurfaceLevel;
  insideGlass: boolean;
  isInsideBar: boolean;
  isInsideContainer: boolean;
  isInsideFloating: boolean;
}

export function useToneGlassContext(): ToneGlassContextState {
  const legacyFloating = React.useContext(ToneGlassSurfaceContext);
  const tier = React.useContext(ToneGlassTierContext);
  const resolvedTier: ToneGlassSurfaceLevel =
    tier !== "none" ? tier : legacyFloating ? "floating" : "none";
  return {
    tier: resolvedTier,
    insideGlass: resolvedTier !== "none",
    isInsideBar: resolvedTier === "bar",
    isInsideContainer: resolvedTier === "bar",
    isInsideFloating: resolvedTier === "floating",
  };
}

export interface ToneGlassSurfaceProviderProps {
  tier?: ToneGlassSurfaceLevel;
  children: React.ReactNode;
}

/**
 * Unified glass surface provider synchronizing `ToneGlassTierContext` and backward-compatible
 * `ToneGlassSurfaceContext` so overlays nested inside `"bar"` surfaces resolve `"floating"` cleanly.
 */
export function ToneGlassSurfaceProvider({
  tier = "floating",
  children,
}: ToneGlassSurfaceProviderProps) {
  return (
    <ToneGlassTierContext.Provider value={tier}>
      <ToneGlassSurfaceContext.Provider value={tier !== "none"}>
        {children}
      </ToneGlassSurfaceContext.Provider>
    </ToneGlassTierContext.Provider>
  );
}

export interface TonePillScrubItem<T extends string> {
  value: T;
  disabled?: boolean;
}

export interface TonePillScrubOptions<T extends string> {
  items: ReadonlyArray<TonePillScrubItem<T>>;
  activeValue: T | undefined;
  enabled: boolean;
  hostRef: React.RefObject<HTMLElement | null>;
  itemRefs: React.RefObject<Array<HTMLElement | null>>;
  onSelect: (value: T) => void;
  glintSelector?: string;
  thresholdPx?: number;
  glideBloomMs?: number;
  glideReleaseMs?: number;
  scaleMode?: "flat" | "velocity";
}

export interface TonePillScrubResult {
  gliding: boolean;
  isScrubbing: boolean;
  scrubPillRef: React.RefObject<HTMLSpanElement | null>;
  initialScrubStyle: React.CSSProperties | undefined;
  triggerGlideBloom: () => void;
  shouldSuppressClick: () => boolean;
  startScrub: (e: React.PointerEvent<HTMLElement>, fallbackEl?: HTMLElement | null) => void;
  updateGlint: (clientX: number, clientY: number, opacity: string) => void;
  clearGlint: () => void;
}

/**
 * Shared horizontal glass-pill drag-to-scrub & specular-glint controller for
 * `ToneTabs`, `ToneSegmentedControl`, and `ToneFloatingDock`:
 * - Zero idle `window` listeners (bound only during active pointer drag)
 * - Horizontal direction lock paired with `touch-pan-y` so mobile vertical scrolling is never trapped
 * - Caches item centers on `pointerdown` and updates DOM `transform` directly without 60-120Hz React re-renders
 * - Strictly deduplicates `onSelect` emissions so `onChange` only fires when the active option actually changes
 */
export function useTonePillScrub<T extends string>({
  items,
  activeValue,
  enabled,
  hostRef,
  itemRefs,
  onSelect,
  glintSelector = "[data-tone-glass-highlight]",
  thresholdPx = 6,
  glideBloomMs = 240,
  glideReleaseMs = 160,
  scaleMode = "flat",
}: TonePillScrubOptions<T>): TonePillScrubResult {
  const [gliding, setGliding] = React.useState(false);
  const [isScrubbing, setIsScrubbing] = React.useState(false);
  const scrubPillRef = React.useRef<HTMLSpanElement | null>(null);
  const initialScrubStyleRef = React.useRef<React.CSSProperties | undefined>(undefined);
  const glideTimerRef = React.useRef<number | null>(null);
  const suppressClickUntilRef = React.useRef<number>(0);
  const prevValueRef = React.useRef<T | undefined>(activeValue);

  const itemsRef = React.useRef(items);
  itemsRef.current = items;
  const activeValueRef = React.useRef(activeValue);
  activeValueRef.current = activeValue;
  const onSelectRef = React.useRef(onSelect);
  onSelectRef.current = onSelect;
  const enabledRef = React.useRef(enabled);
  enabledRef.current = enabled;

  const dragRef = React.useRef<{
    active: boolean;
    moved: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    pillWidth: number;
    hostLeft: number;
    hostWidth: number;
    centers: Array<{ value: T; center: number }>;
    lastEmitted: T | undefined;
    cleanup: (() => void) | null;
  }>({
    active: false,
    moved: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    pillWidth: 0,
    hostLeft: 0,
    hostWidth: 0,
    centers: [],
    lastEmitted: undefined,
    cleanup: null,
  });

  const detachDragListeners = React.useCallback(() => {
    const cleanup = dragRef.current.cleanup;
    dragRef.current.cleanup = null;
    if (cleanup) cleanup();
  }, []);

  React.useEffect(() => {
    return () => {
      detachDragListeners();
      if (glideTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(glideTimerRef.current);
      }
    };
  }, [detachDragListeners]);

  const triggerGlideBloom = React.useCallback(() => {
    if (!enabledRef.current || typeof window === "undefined") return;
    setGliding(true);
    if (glideTimerRef.current !== null) window.clearTimeout(glideTimerRef.current);
    glideTimerRef.current = window.setTimeout(() => {
      glideTimerRef.current = null;
      if (!dragRef.current.active) setGliding(false);
    }, glideBloomMs);
  }, [glideBloomMs]);

  React.useEffect(() => {
    if (prevValueRef.current !== activeValue) {
      prevValueRef.current = activeValue;
      if (!dragRef.current.active) {
        triggerGlideBloom();
      }
    }
  }, [activeValue, triggerGlideBloom]);

  const updateGlint = React.useCallback(
    (clientX: number, clientY: number, opacity: string) => {
      if (!enabledRef.current) return;
      const host = hostRef.current;
      if (!host) return;
      const pill = host.querySelector<HTMLElement>(glintSelector);
      if (!pill) return;
      const rect = pill.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const x = Math.max(-20, Math.min(120, ((clientX - rect.left) / rect.width) * 100));
      const y = Math.max(-20, Math.min(120, ((clientY - rect.top) / rect.height) * 100));
      pill.style.setProperty("--tone-glint-x", `${x.toFixed(1)}%`);
      pill.style.setProperty("--tone-glint-y", `${y.toFixed(1)}%`);
      pill.style.setProperty("--tone-glint-o", opacity);
    },
    [glintSelector, hostRef]
  );

  const clearGlint = React.useCallback(() => {
    const host = hostRef.current;
    if (!host) return;
    const pill = host.querySelector<HTMLElement>(glintSelector);
    if (pill) pill.style.setProperty("--tone-glint-o", "0");
  }, [glintSelector, hostRef]);

  const shouldSuppressClick = React.useCallback(() => {
    return Date.now() < suppressClickUntilRef.current;
  }, []);

  const startScrub = React.useCallback(
    (e: React.PointerEvent<HTMLElement>, fallbackEl?: HTMLElement | null) => {
      if (!enabledRef.current || typeof window === "undefined") return;
      if (e.button !== 0) return;
      const host = hostRef.current;
      if (!host) return;

      detachDragListeners();

      const currentItems = itemsRef.current;
      const currentRefs = itemRefs.current;
      const activeIdx = currentItems.findIndex((item) => item.value === activeValueRef.current);
      const activeEl =
        (activeIdx >= 0 ? currentRefs[activeIdx] : null) ?? fallbackEl ?? e.currentTarget;
      const hostRect = host.getBoundingClientRect();
      if (hostRect.width <= 0) return;

      const centers: Array<{ value: T; center: number }> = [];
      currentItems.forEach((item, idx) => {
        if (item.disabled) return;
        const el = currentRefs[idx];
        if (!el) return;
        centers.push({
          value: item.value,
          center: el.offsetLeft + el.offsetWidth / 2,
        });
      });

      const d = dragRef.current;
      d.active = true;
      d.moved = false;
      d.pointerId = e.pointerId;
      d.startX = e.clientX;
      d.startY = e.clientY;
      d.lastX = e.clientX;
      d.pillWidth = activeEl?.offsetWidth || e.currentTarget.offsetWidth;
      d.hostLeft = hostRect.left;
      d.hostWidth = hostRect.width;
      d.centers = centers;
      d.lastEmitted = activeValueRef.current;

      const computeTransform = (left: number, stretchX: number): string => {
        if (scaleMode === "velocity") {
          const scaleY = 1.24 - (stretchX - 1.1) * 0.4;
          return `translate3d(${left}px, 0, 0) scale(${stretchX.toFixed(3)}, ${scaleY.toFixed(3)})`;
        }
        return `translate3d(${left}px, 0, 0) scale(1.07, 1.14)`;
      };

      const finish = (cancelled: boolean) => {
        const wasMoved = d.moved;
        d.active = false;
        d.moved = false;
        detachDragListeners();
        initialScrubStyleRef.current = undefined;
        setIsScrubbing(false);
        if (wasMoved && !cancelled) {
          suppressClickUntilRef.current = Date.now() + 180;
          if (glideTimerRef.current !== null) window.clearTimeout(glideTimerRef.current);
          glideTimerRef.current = window.setTimeout(() => {
            glideTimerRef.current = null;
            setGliding(false);
          }, glideReleaseMs);
        } else {
          setGliding(false);
        }
      };

      const onWindowPointerMove = (ev: PointerEvent) => {
        if (!d.active || ev.pointerId !== d.pointerId) return;
        const absDx = Math.abs(ev.clientX - d.startX);
        const absDy = Math.abs(ev.clientY - d.startY);
        if (!d.moved) {
          if (absDx < thresholdPx && absDy < thresholdPx) return;
          // Yield to native vertical page scroll when vertical motion dominates
          if (absDy > absDx) {
            finish(true);
            return;
          }
          d.moved = true;
        }

        const vel = Math.abs(ev.clientX - d.lastX);
        d.lastX = ev.clientX;
        const stretchX = scaleMode === "velocity" ? Math.min(1.22, 1.1 + vel * 0.005) : 1.07;

        const maxLeft = Math.max(0, d.hostWidth - d.pillWidth);
        const clampedLeft = Math.max(
          0,
          Math.min(maxLeft, ev.clientX - d.hostLeft - d.pillWidth / 2)
        );
        const transform = computeTransform(clampedLeft, stretchX);

        if (scrubPillRef.current) {
          scrubPillRef.current.style.width = `${d.pillWidth}px`;
          scrubPillRef.current.style.transform = transform;
        } else {
          initialScrubStyleRef.current = {
            width: `${d.pillWidth}px`,
            transform,
            ["--tone-glint-x" as string]: "50%",
            ["--tone-glint-y" as string]: scaleMode === "velocity" ? "22%" : "25%",
            ["--tone-glint-o" as string]: "1",
          };
          setGliding(true);
          setIsScrubbing(true);
        }

        const center = clampedLeft + d.pillWidth / 2;
        let nearestValue: T | undefined;
        let minDist = Number.POSITIVE_INFINITY;
        for (let i = 0; i < d.centers.length; i += 1) {
          const entry = d.centers[i]!;
          const dist = Math.abs(center - entry.center);
          if (dist < minDist) {
            minDist = dist;
            nearestValue = entry.value;
          }
        }
        if (nearestValue !== undefined && nearestValue !== d.lastEmitted) {
          d.lastEmitted = nearestValue;
          onSelectRef.current(nearestValue);
        }
      };

      const onWindowPointerUp = (ev: PointerEvent) => {
        if (!d.active || ev.pointerId !== d.pointerId) return;
        finish(false);
      };

      const onWindowPointerCancel = (ev: PointerEvent) => {
        if (!d.active || ev.pointerId !== d.pointerId) return;
        finish(true);
      };

      const onWindowBlur = () => {
        if (!d.active) return;
        finish(true);
      };

      window.addEventListener("pointermove", onWindowPointerMove, { passive: true });
      window.addEventListener("pointerup", onWindowPointerUp, { passive: true });
      window.addEventListener("pointercancel", onWindowPointerCancel, { passive: true });
      window.addEventListener("blur", onWindowBlur);
      d.cleanup = () => {
        window.removeEventListener("pointermove", onWindowPointerMove);
        window.removeEventListener("pointerup", onWindowPointerUp);
        window.removeEventListener("pointercancel", onWindowPointerCancel);
        window.removeEventListener("blur", onWindowBlur);
      };
    },
    [detachDragListeners, glideReleaseMs, hostRef, itemRefs, scaleMode, thresholdPx]
  );

  return {
    gliding,
    isScrubbing,
    scrubPillRef,
    initialScrubStyle: isScrubbing ? initialScrubStyleRef.current : undefined,
    triggerGlideBloom,
    shouldSuppressClick,
    startScrub,
    updateGlint,
    clearGlint,
  };
}

export interface ToneGlassSwapProps {
  children: React.ReactNode;
  swapKey: string | number;
  className?: string;
}

export function ToneGlassSwap({ children, swapKey, className = "" }: ToneGlassSwapProps) {
  return (
    <span
      key={swapKey}
      className={
        className
          ? `tone-glass-swap inline-flex animate-[tone-swap-in_var(--tone-dur-page-enter)_var(--tone-ease-out)_both] items-center justify-center ${className}`
          : "tone-glass-swap inline-flex animate-[tone-swap-in_var(--tone-dur-page-enter)_var(--tone-ease-out)_both] items-center justify-center"
      }
    >
      {children}
    </span>
  );
}
