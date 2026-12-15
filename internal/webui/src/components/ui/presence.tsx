"use client";
/* @tone-ui-primitive */

import { AnimatePresence, motion, type Transition } from "motion/react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import {
  resolveToneTransition,
  TONE_DURATIONS,
  TONE_EASE_OUT,
  TONE_ENTER_TRANSITION,
  TONE_EXIT_TRANSITION,
  TONE_SPRING_GENTLE,
  TONE_SPRING_TACTILE,
} from "@/lib/tone-motion";
import { useIsomorphicLayoutEffect, useToneMotionMode } from "@/lib/tone-runtime";

export type TonePresenceState = "entering" | "open" | "exiting";

/**
 * Interruptible bidirectional mount/exit state machine for overlays.
 */
export function usePresence(
  open: boolean,
  exitMs = 180
): { present: boolean; state: TonePresenceState } {
  const mode = useToneMotionMode();
  const reduced = mode !== "normal";
  const [present, setPresent] = React.useState(open);
  const [state, setState] = React.useState<TonePresenceState>(open ? "open" : "exiting");
  const presentRef = React.useRef(present);
  presentRef.current = present;
  const timerRef = React.useRef<number | null>(null);
  const rafRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (open) {
      setPresent(true);
      presentRef.current = true;
      if (reduced) {
        setState("open");
        return;
      }
      setState("entering");
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          setState("open");
        });
      });
    } else if (presentRef.current) {
      setState("exiting");
      const delay = reduced ? 0 : exitMs;
      if (delay <= 0) {
        presentRef.current = false;
        setPresent(false);
      } else {
        timerRef.current = window.setTimeout(() => {
          presentRef.current = false;
          setPresent(false);
        }, delay);
      }
    }

    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [open, exitMs, reduced]);

  return { present, state };
}

/**
 * Measures active tab/segment geometry via offsetLeft/offsetWidth + ResizeObserver.
 * Suppresses first-frame transition via `ready` flag to avoid mount slide flash.
 */
export function useSlidingIndicator(
  containerRef: React.RefObject<HTMLElement | null>,
  activeKey: string
): { left: number; width: number; right: number; ready: boolean } {
  const [metrics, setMetrics] = React.useState({ left: 0, width: 0, right: 0 });
  const [ready, setReady] = React.useState(false);
  const hasMeasuredRef = React.useRef(false);

  const measure = React.useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const escaped = activeKey.replace(/["\\]/g, "\\$&");
    const activeEl = container.querySelector<HTMLElement>(`[data-tone-indicator-key="${escaped}"]`);
    if (!activeEl) return;
    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    const right = Math.max(0, container.clientWidth - left - width);
    setMetrics((prev) =>
      prev.left === left && prev.width === width && prev.right === right
        ? prev
        : { left, width, right }
    );
    if (!hasMeasuredRef.current) {
      hasMeasuredRef.current = true;
      window.requestAnimationFrame(() => setReady(true));
    }
  }, [containerRef, activeKey]);

  useIsomorphicLayoutEffect(() => {
    measure();
    const container = containerRef.current;
    if (!container) return;
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(container);
    window.addEventListener("resize", measure);
    let active = true;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (active) measure();
      });
    }
    return () => {
      active = false;
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure, containerRef]);

  return { ...metrics, ready };
}

/* ==========================================================================
 * 0.2 Silky Presence, Collapse, Morphing & Layout Motion Primitives
 * ========================================================================== */

export interface ToneCollapseProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Controls expanded/collapsed state via interruptible zero-reflow CSS `grid-template-rows: 0fr -> 1fr`. */
  open: boolean;
  /** Optional class applied to the inner clipping container (`min-height: 0; overflow: hidden`). */
  innerClassName?: string;
  /** When `true`, unmounts children after the collapse transition settles (default `false`). */
  unmountOnExit?: boolean;
  /** Fired once the expand or collapse transition settles. */
  onTransitionDone?: (open: boolean) => void;
  children: React.ReactNode;
}

/**
 * Interruptible zero-reflow height collapse primitive powered by CSS `grid-template-rows: 0fr -> 1fr`
 * (`.tone-collapse` / `.tone-collapse-inner`):
 * - Enter: `180ms` (`--tone-dur-page-enter`), Exit: `120ms` (`--tone-dur-page-exit`)
 * - `prefers-reduced-motion: reduce`: instant geometry + calm `120ms` opacity fade
 * - `data-tone-motion="instant"`: true `0ms` cut
 */
export function ToneCollapse({
  open,
  innerClassName = "",
  unmountOnExit = false,
  onTransitionDone,
  className = "",
  onTransitionEnd,
  children,
  ...rest
}: ToneCollapseProps) {
  const mode = useToneMotionMode();
  const [mounted, setMounted] = React.useState(open);
  const [visualOpen, setVisualOpen] = React.useState(open);
  const onDoneRef = React.useRef(onTransitionDone);
  onDoneRef.current = onTransitionDone;
  const mountedRef = React.useRef(open);
  const prevOpenRef = React.useRef(open);
  const settledRef = React.useRef(true);
  const exitTimerRef = React.useRef<number | null>(null);

  const clearExitTimer = React.useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }, []);

  const reportDone = React.useCallback((nextOpen: boolean) => {
    if (settledRef.current) return;
    settledRef.current = true;
    onDoneRef.current?.(nextOpen);
  }, []);

  React.useEffect(() => {
    clearExitTimer();
    const openChanged = prevOpenRef.current !== open;
    if (openChanged) {
      prevOpenRef.current = open;
      settledRef.current = false;
    }

    if (!unmountOnExit) {
      mountedRef.current = true;
      setMounted(true);
      setVisualOpen(open);
      if (openChanged && (mode === "instant" || typeof window === "undefined")) {
        reportDone(open);
      }
      return clearExitTimer;
    }

    if (open) {
      mountedRef.current = true;
      setMounted(true);
      if (mode === "instant" || typeof window === "undefined") {
        setVisualOpen(true);
        if (openChanged) reportDone(true);
        return clearExitTimer;
      }
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setVisualOpen(true);
        });
      });
      return () => {
        clearExitTimer();
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    }

    setVisualOpen(false);
    if (!mountedRef.current && !openChanged) {
      return clearExitTimer;
    }
    if (mode === "instant" || typeof window === "undefined") {
      mountedRef.current = false;
      setMounted(false);
      reportDone(false);
      return clearExitTimer;
    }
    exitTimerRef.current = window.setTimeout(() => {
      exitTimerRef.current = null;
      mountedRef.current = false;
      setMounted(false);
      reportDone(false);
    }, 220);
    return clearExitTimer;
  }, [open, unmountOnExit, mode, clearExitTimer, reportDone]);

  if (unmountOnExit && !mounted && !open) {
    return null;
  }

  const effectiveOpen = unmountOnExit ? visualOpen : open;

  return (
    <div
      data-open={effectiveOpen ? "true" : "false"}
      aria-hidden={!open}
      inert={!open}
      onTransitionEnd={(e) => {
        onTransitionEnd?.(e);
        if (e.target !== e.currentTarget) return;
        if (e.propertyName !== "grid-template-rows" && e.propertyName !== "opacity") return;
        if (open !== effectiveOpen) return;
        if (unmountOnExit && !open) {
          clearExitTimer();
          mountedRef.current = false;
          setMounted(false);
        }
        reportDone(open);
      }}
      className={toneCn("tone-collapse", !open && "pointer-events-none", className)}
      {...rest}
    >
      <div className={toneCn("tone-collapse-inner", innerClassName)}>{children}</div>
    </div>
  );
}

export type TonePresenceVariant = "fade-scale" | "slide-up" | "slide-down" | "collapse" | "pop";

/**
 * Unified enter/exit presence wrapper supporting spring scale/slide/pop and zero-reflow `ToneCollapse`:
 * - `"fade-scale"` delivers restrained `opacity + scale + subtle y` motion without applying an outer
 *   CSS `filter` on the wrapper (preserving descendant `position: fixed` containing blocks).
 * - `"slide-up"` / `"slide-down"` respect the `14px` (`--tone-page-travel`) spatial travel budget.
 * - `"collapse"` delegates directly to `ToneCollapse` (`grid-template-rows: 0fr -> 1fr`).
 * - Honors three-state motion degradation: `normal` -> spring/ease, `reduced` -> `120ms` opacity, `instant` -> `0ms`.
 */
export function TonePresence({
  show,
  variant = "fade-scale",
  triggerKey,
  className = "",
  children,
}: {
  show: boolean;
  variant?: TonePresenceVariant;
  triggerKey?: string | number;
  className?: string;
  children: React.ReactNode;
}) {
  const mode = useToneMotionMode();
  const reduced = mode !== "normal";

  if (variant === "collapse") {
    return (
      <ToneCollapse open={show} className={className}>
        {children}
      </ToneCollapse>
    );
  }

  const exitTransition = resolveToneTransition(TONE_EXIT_TRANSITION, mode);
  const gentleTransition = resolveToneTransition(TONE_SPRING_GENTLE, mode);
  const tactileTransition = resolveToneTransition(TONE_SPRING_TACTILE, mode);

  const states = reduced
    ? {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0, transition: exitTransition },
        transition: gentleTransition,
      }
    : {
        "fade-scale": {
          initial: { opacity: 0, scale: 0.96, y: 10 },
          animate: { opacity: 1, scale: 1, y: 0 },
          exit: {
            opacity: 0,
            scale: 0.97,
            y: -6,
            transition: exitTransition,
          },
          transition: gentleTransition,
        },
        "slide-up": {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          exit: {
            opacity: 0,
            y: -10,
            transition: exitTransition,
          },
          transition: gentleTransition,
        },
        "slide-down": {
          initial: { opacity: 0, y: -14 },
          animate: { opacity: 1, y: 0 },
          exit: {
            opacity: 0,
            y: 10,
            transition: exitTransition,
          },
          transition: gentleTransition,
        },
        pop: {
          initial: { opacity: 0, scale: 0.9 },
          animate: { opacity: 1, scale: 1 },
          exit: {
            opacity: 0,
            scale: 0.92,
            transition: exitTransition,
          },
          transition: tactileTransition,
        },
      }[variant];

  return (
    <AnimatePresence mode="wait" initial={false}>
      {show && (
        <motion.div
          key={triggerKey ?? "tone-presence"}
          initial={mode === "instant" ? false : states.initial}
          animate={states.animate}
          exit={states.exit}
          transition={states.transition}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Silky scene mount reveal: pure opacity + subtle y lift (never applies CSS filter on root wrapper,
 * preventing containing-block lockouts for descendants).
 */
export function ToneSceneReveal({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const mode = useToneMotionMode();
  const reduced = mode !== "normal";
  const ref = React.useRef<HTMLDivElement | null>(null);

  return (
    <motion.div
      ref={ref}
      initial={mode === "instant" ? false : reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={resolveToneTransition(
        { duration: TONE_DURATIONS.surface, ease: TONE_EASE_OUT },
        mode
      )}
      onAnimationComplete={() => {
        if (ref.current) {
          ref.current.style.transform = "";
          ref.current.style.filter = "";
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Staggered entrance element for hero copy, KPI cards, activity rows, chat turns, and settings panels.
 * Set `viewportTrigger` for below-the-fold sections to trigger smoothly via `whileInView`.
 */
export function ToneRevealItem({
  delay = 0,
  y = 14,
  x = 0,
  viewportTrigger = false,
  className = "",
  children,
}: {
  delay?: number;
  y?: number;
  x?: number;
  viewportTrigger?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const mode = useToneMotionMode();
  const reduced = mode !== "normal";

  const initialState = mode === "instant" ? false : reduced ? { opacity: 0 } : { opacity: 0, x, y };

  const visibleState = reduced
    ? { opacity: 1 }
    : {
        opacity: 1,
        x: 0,
        y: 0,
      };

  const transition: Transition = resolveToneTransition({ ...TONE_SPRING_GENTLE, delay }, mode);

  if (viewportTrigger) {
    return (
      <motion.div
        initial={initialState}
        whileInView={visibleState}
        viewport={{ once: true, amount: 0.16 }}
        transition={transition}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={initialState}
      animate={visibleState}
      transition={transition}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Compositor-only `scaleY` spring-growing monochrome bar for charts: rises cleanly from the baseline
 * without per-frame layout reflow and glides on data updates.
 */
export function ToneAnimatedBar({
  heightPx,
  delay = 0,
  className = "",
}: {
  heightPx: number;
  delay?: number;
  className?: string;
}) {
  const mode = useToneMotionMode();
  const reduced = mode !== "normal";
  return (
    <motion.div
      initial={
        mode === "instant"
          ? false
          : reduced
            ? { scaleY: 1, opacity: 0.88 }
            : { scaleY: 0, opacity: 0.35 }
      }
      animate={{ scaleY: 1, opacity: 0.88 }}
      whileHover={reduced ? { opacity: 1 } : { opacity: 1, scaleY: 1.03 }}
      transition={resolveToneTransition({ ...TONE_SPRING_GENTLE, delay }, mode)}
      style={{ height: heightPx, originY: 1 }}
      className={toneCn(
        "w-full rounded-t-[var(--tone-radius-sm)] bg-[var(--tone-primary)]",
        className
      )}
    />
  );
}

/**
 * Smooth text morphing when labels/status copy change (Motion Primitives style).
 */
export function ToneTextMorph({ text, className = "" }: { text: string; className?: string }) {
  const mode = useToneMotionMode();
  const reduced = mode !== "normal";
  return (
    <span className={toneCn("relative inline-flex items-center overflow-hidden", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={text}
          initial={mode === "instant" ? false : reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={
            reduced
              ? { opacity: 0, transition: resolveToneTransition(TONE_EXIT_TRANSITION, mode) }
              : {
                  opacity: 0,
                  y: -6,
                  transition: resolveToneTransition(TONE_EXIT_TRANSITION, mode),
                }
          }
          transition={resolveToneTransition(TONE_ENTER_TRANSITION, mode)}
          className="inline-block whitespace-nowrap"
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
