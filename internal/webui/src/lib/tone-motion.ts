export interface ToneTransition {
  type?: "spring" | "tween" | "inertia" | "keyframes" | false;
  duration?: number;
  ease?: readonly [number, number, number, number] | "linear" | "easeIn" | "easeOut" | "easeInOut";
  stiffness?: number;
  damping?: number;
  mass?: number;
  delay?: number;
  [property: string]: unknown;
}

export const TONE_EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const TONE_EASE_DRAWER = [0.32, 0.72, 0, 1] as const;

/** Unified motion durations (seconds) — 1:1 parity with CSS `--tone-dur-*` ladder. */
export const TONE_DURATIONS = {
  instant: 0.075,
  micro: 0.11,
  control: 0.16,
  surface: 0.22,
  panel: 0.22,
  sheet: 0.3,
  spring: 0.36,
  roll: 0.44,
  pageExit: 0.12,
  pageEnter: 0.18,
} as const;

/** Unified tactile press-scale ladder aligned with DESIGN.md (`0.98` control / `0.95` icon / `0.99` card). */
export const TONE_PRESS = {
  control: 0.98,
  card: 0.99,
  icon: 0.95,
} as const;

/** Bounded choreography stagger constants (total wave capped at <= 160ms). */
export const TONE_STAGGER = {
  tight: 0.025,
  base: 0.04,
  maxTotal: 0.16,
} as const;

/** Computes a bounded stagger delay (seconds) so long lists never accumulate sluggish tails. */
export function toneStaggerDelay(
  index: number,
  step: number = TONE_STAGGER.base,
  maxTotal: number = TONE_STAGGER.maxTotal
): number {
  if (index <= 0 || step <= 0 || maxTotal <= 0) return 0;
  return Math.round(Math.min(index * step, maxTotal) * 10000) / 10000;
}

/** Restrained 280ms horizontal error-shake tween (`TONE_EASE_OUT`, zero elastic wobble). */
export const TONE_ERROR_SHAKE: {
  x: number[];
  transition: ToneTransition;
} = {
  x: [0, -5, 5, -3, 3, -1, 0],
  transition: {
    duration: 0.28,
    ease: TONE_EASE_OUT,
  },
};

/** Snappy spring (k=520, c=38, m=0.9, zeta=0.878) — exact match for CSS `--tone-ease-spring-snappy`. */
export const TONE_SPRING_SNAPPY: ToneTransition = {
  type: "spring",
  stiffness: 520,
  damping: 38,
  mass: 0.9,
};

/** Gentle settling spring (k=320, c=34, m=1, zeta=0.950) — exact match for CSS `--tone-ease-spring-soft`. */
export const TONE_SPRING_GENTLE: ToneTransition = {
  type: "spring",
  stiffness: 320,
  damping: 34,
  mass: 1,
};

/** Micro-tactile detent spring (k=500, c=30, m=0.8, zeta=0.750, 2.8% overshoot) — exact match for CSS `--tone-ease-spring-tactile`. */
export const TONE_SPRING_TACTILE: ToneTransition = {
  type: "spring",
  stiffness: 500,
  damping: 30,
  mass: 0.8,
};

/** Damped fluid spring (k=420, c=34, m=0.85, zeta=0.900) — exact match for CSS `--tone-ease-spring`. */
export const TONE_SPRING_FLUID: ToneTransition = {
  type: "spring",
  stiffness: 420,
  damping: 34,
  mass: 0.85,
};

/** Standard enter transition (160ms = `--tone-dur-control`). */
export const TONE_ENTER_TRANSITION: ToneTransition = {
  duration: TONE_DURATIONS.control,
  ease: TONE_EASE_OUT,
};

/** Standard exit transition (110ms = `--tone-dur-micro`; exit faster than enter). */
export const TONE_EXIT_TRANSITION: ToneTransition = {
  duration: TONE_DURATIONS.micro,
  ease: TONE_EASE_OUT,
};

/** Standard page enter transition (180ms = `--tone-dur-page-enter`; always <= 250ms). */
export const TONE_PAGE_ENTER_TRANSITION: ToneTransition = {
  duration: TONE_DURATIONS.pageEnter,
  ease: TONE_EASE_OUT,
};

/** Standard page exit transition (120ms = `--tone-dur-page-exit`; exit faster than enter). */
export const TONE_PAGE_EXIT_TRANSITION: ToneTransition = {
  duration: TONE_DURATIONS.pageExit,
  ease: TONE_EASE_OUT,
};

/** Architectural spatial travel distance (px) for hierarchical drill-in/back transitions. */
export const TONE_PAGE_TRAVEL = 14;

/** Calm opacity fallback under `prefers-reduced-motion: reduce` (120ms). */
export const TONE_REDUCED_TRANSITION: ToneTransition = {
  duration: 0.12,
  ease: "easeOut",
};

/** Zero-latency instant cut under `data-tone-motion="instant"` (0ms). */
export const TONE_INSTANT_TRANSITION: ToneTransition = {
  duration: 0,
};

/** Three-state motion mode separating calm OS reduced-motion (120ms opacity) from true 0ms instant mode. */
export type ToneMotionMode = "normal" | "reduced" | "instant";

/**
 * Resolves a Motion transition cleanly across Tone UI's three motion tiers:
 * - `"normal"` -> returns `normal`
 * - `"reduced"` (`prefers-reduced-motion: reduce`) -> returns `reducedOverride ?? TONE_REDUCED_TRANSITION` (120ms opacity)
 * - `"instant"` (`data-tone-motion="instant"`) -> returns `TONE_INSTANT_TRANSITION` (true 0ms)
 */
export function resolveToneTransition<T extends object = ToneTransition>(
  normal: T,
  mode: ToneMotionMode,
  reducedOverride?: T
): T {
  if (mode === "instant") return TONE_INSTANT_TRANSITION as unknown as T;
  if (mode === "reduced") return (reducedOverride ?? TONE_REDUCED_TRANSITION) as unknown as T;
  return normal;
}
