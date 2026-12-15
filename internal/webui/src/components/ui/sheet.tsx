"use client";
/* @tone-ui-primitive */

import { Drawer as BaseDrawer } from "@base-ui/react/drawer";
import { X } from "lucide-react";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { type ToneLocale, triggerToneSound } from "@/lib/tone-format";
import { TONE_ICON_STROKE } from "@/components/ui/icons";
import {
  resolveToneTransition,
  TONE_DURATIONS,
  TONE_EASE_DRAWER,
  TONE_EASE_OUT,
  TONE_SPRING_FLUID,
} from "@/lib/tone-motion";
import {
  TonePortal,
  TonePortalContext,
  useDialogA11y,
  useModalStack,
  useToneBasePortal,
} from "@/lib/tone-portal";
import {
  ToneGlassSurfaceProvider,
  triggerToneHaptic,
  useToneLocale,
  useToneMotionMode,
} from "@/lib/tone-runtime";
import { useToneVisualViewport } from "@/lib/tone-visual-viewport";
import { ToneButton } from "@/components/ui/button";

let toneScaleBgCount = 0;

let toneScaleBgTarget: HTMLElement | null = null;

let toneScaleBgSaved: {
  transform: string;
  borderRadius: string;
  transformOrigin: string;
  transition: string;
  overflow: string;
} | null = null;

let toneScaleBgCleanupTimer: number | null = null;

function acquireToneScaleBackground(protectedNode?: HTMLElement | null): boolean {
  if (typeof document === "undefined") return false;
  if (toneScaleBgCleanupTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(toneScaleBgCleanupTimer);
    toneScaleBgCleanupTimer = null;
  }
  if (toneScaleBgCount === 0) {
    const candidate =
      toneScaleBgTarget ??
      document.querySelector<HTMLElement>("[data-tone-scale-root]") ??
      document.getElementById("root") ??
      (Array.from(document.body.children).find(
        (el) =>
          el instanceof HTMLElement &&
          !el.hasAttribute("data-tone-portal-layer") &&
          !el.hasAttribute("data-tone-portal-scope")
      ) as HTMLElement | undefined) ??
      null;
    if (!candidate) return false;
    const containsProtected =
      Boolean(protectedNode && candidate.contains(protectedNode)) ||
      Boolean(
        candidate.querySelector(
          '[data-tone-portal-layer="true"] [aria-modal="true"], [data-tone-portal-layer="true"] [role="dialog"], [data-tone-portal-layer="true"] [role="alertdialog"]'
        )
      );
    if (containsProtected) return false;

    if (!toneScaleBgSaved) {
      toneScaleBgTarget = candidate;
      toneScaleBgSaved = {
        transform: candidate.style.transform,
        borderRadius: candidate.style.borderRadius,
        transformOrigin: candidate.style.transformOrigin,
        transition: candidate.style.transition,
        overflow: candidate.style.overflow,
      };
    }
    const scrollY = typeof window !== "undefined" ? Math.max(0, Math.round(window.scrollY)) : 0;
    candidate.style.transformOrigin = scrollY > 0 ? `center ${scrollY}px` : "center top";
    candidate.style.transition =
      "transform var(--tone-dur-sheet, 300ms) var(--tone-ease-drawer, cubic-bezier(0.32, 0.72, 0, 1)), border-radius var(--tone-dur-sheet, 300ms) var(--tone-ease-drawer, cubic-bezier(0.32, 0.72, 0, 1))";
    candidate.style.borderRadius = "var(--tone-radius-xl, 22px)";
    candidate.style.overflow = "clip";
    candidate.style.transform = "scale(0.97) translate3d(0, 8px, 0)";
  } else if (toneScaleBgTarget && protectedNode && toneScaleBgTarget.contains(protectedNode)) {
    return false;
  }
  toneScaleBgCount += 1;
  return true;
}

function releaseToneScaleBackground() {
  if (typeof document === "undefined") return;
  toneScaleBgCount = Math.max(0, toneScaleBgCount - 1);
  if (toneScaleBgCount === 0 && toneScaleBgTarget && toneScaleBgSaved) {
    const el = toneScaleBgTarget;
    const saved = toneScaleBgSaved;
    const finalize = () => {
      toneScaleBgCleanupTimer = null;
      if (toneScaleBgCount > 0) return;
      el.style.overflow = saved.overflow;
      el.style.transformOrigin = saved.transformOrigin;
      el.style.transition = saved.transition;
      toneScaleBgTarget = null;
      toneScaleBgSaved = null;
    };
    el.style.transition =
      "transform var(--tone-dur-surface, 220ms) var(--tone-ease-drawer, cubic-bezier(0.32, 0.72, 0, 1)), border-radius var(--tone-dur-surface, 220ms) var(--tone-ease-drawer, cubic-bezier(0.32, 0.72, 0, 1))";
    el.style.transform = saved.transform;
    el.style.borderRadius = saved.borderRadius;
    if (typeof window !== "undefined") {
      toneScaleBgCleanupTimer = window.setTimeout(finalize, 260);
    } else {
      finalize();
    }
  }
}

export function ToneSheet({
  open,
  onClose,
  onOpenChange,
  title,
  subtitle,
  description,
  children,
  footer,
  side = "right",
  snapPoints,
  defaultSnapPoint,
  activeSnapPoint,
  onSnapPointChange,
  scaleBackground = false,
  contained = false,
  role = "dialog",
  closeOnBackdropClick = true,
  closeOnEscape = true,
  closeDisabled = false,
  ariaDescribedby,
  "aria-describedby": ariaDescribedbyKebab,
  locale: localeProp,
  className = "",
}: {
  open: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  subtitle?: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  side?: "right" | "left" | "bottom";
  snapPoints?: ReadonlyArray<number>;
  defaultSnapPoint?: number;
  activeSnapPoint?: number;
  onSnapPointChange?: (snap: number) => void;
  scaleBackground?: boolean;
  /** Render inside the nearest `relative` container instead of portaling to `document.body`. */
  contained?: boolean;
  role?: "dialog" | "alertdialog";
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  closeDisabled?: boolean;
  ariaDescribedby?: string;
  "aria-describedby"?: string;
  locale?: ToneLocale;
  className?: string;
}) {
  const locale = useToneLocale(localeProp);
  const isZh = locale === "zh";
  const portalCtxContainer = React.useContext(TonePortalContext);
  const portal = useToneBasePortal();
  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const dragControls = useDragControls();
  const motionMode = useToneMotionMode();
  const reduced = motionMode !== "normal";
  const resolvedSubtitle = description ?? subtitle;
  const sheetId = React.useId();
  const titleId = title ? `${sheetId}-title` : undefined;
  const subtitleId = resolvedSubtitle ? `${sheetId}-desc` : undefined;
  const resolvedDescribedBy =
    [ariaDescribedbyKebab, ariaDescribedby, subtitleId].filter(Boolean).join(" ") || undefined;

  const useBaseDrawer = !contained && !portal.isInline;

  const handleClose = React.useCallback(() => {
    onClose?.();
    onOpenChange?.(false);
  }, [onClose, onOpenChange]);

  // For contained mode, keep full local dialog a11y; for BaseDrawer mode, coordinate dynamic modal stack z-index & top-only Escape.
  const { zIndex: stackZIndex, isTop } = useModalStack(
    open && useBaseDrawer,
    closeOnEscape && !closeDisabled ? handleClose : undefined,
    "modal"
  );
  const { zIndex: inlineZIndex } = useDialogA11y(open && !useBaseDrawer, panelRef, handleClose, {
    closeOnEscape: closeOnEscape && !closeDisabled,
    lockScroll: !contained && !useBaseDrawer,
  });
  const zIndex = useBaseDrawer ? stackZIndex : inlineZIndex;

  const isBottom = side === "bottom";
  useToneVisualViewport({ enabled: open && !contained });

  const sortedSnaps = React.useMemo(() => {
    if (!isBottom || !snapPoints || snapPoints.length === 0) return [] as number[];
    return [...snapPoints]
      .filter((n) => Number.isFinite(n) && n > 0)
      .map((n) => Math.min(0.96, Math.max(0.2, n > 1 ? n / 100 : n)))
      .sort((a, b) => a - b);
  }, [isBottom, snapPoints]);

  const resolveSnapIdx = React.useCallback(
    (target: number | undefined): number => {
      if (sortedSnaps.length === 0) return 0;
      if (target === undefined) return 0;
      const exactIdx = sortedSnaps.findIndex((s) => Math.abs(s - target) < 0.005);
      if (exactIdx >= 0) return exactIdx;
      if (Number.isInteger(target) && target >= 0 && target < sortedSnaps.length) {
        return target;
      }
      let best = 0;
      let bestDist = Infinity;
      sortedSnaps.forEach((s, i) => {
        const d = Math.abs(s - target);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      return best;
    },
    [sortedSnaps]
  );

  const [internalSnapIdx, setInternalSnapIdx] = React.useState<number>(() =>
    resolveSnapIdx(defaultSnapPoint)
  );

  React.useEffect(() => {
    if (open && sortedSnaps.length > 0 && activeSnapPoint === undefined) {
      setInternalSnapIdx(resolveSnapIdx(defaultSnapPoint));
    }
  }, [open, sortedSnaps.length, defaultSnapPoint, activeSnapPoint, resolveSnapIdx]);

  const snapIdx =
    activeSnapPoint !== undefined
      ? resolveSnapIdx(activeSnapPoint)
      : Math.min(internalSnapIdx, Math.max(0, sortedSnaps.length - 1));
  const activeSnapFraction = sortedSnaps.length > 0 ? sortedSnaps[snapIdx] : undefined;

  const commitSnapIdx = React.useCallback(
    (nextIdx: number) => {
      if (sortedSnaps.length === 0) return;
      const clamped = Math.max(0, Math.min(sortedSnaps.length - 1, nextIdx));
      if (clamped !== snapIdx) {
        triggerToneHaptic("selection");
        triggerToneSound("tick");
      }
      if (activeSnapPoint === undefined) setInternalSnapIdx(clamped);
      onSnapPointChange?.(sortedSnaps[clamped]!);
    },
    [sortedSnaps, snapIdx, activeSnapPoint, onSnapPointChange]
  );

  React.useEffect(() => {
    if (!open || !scaleBackground || reduced || contained) return;
    const acquired = acquireToneScaleBackground(panelRef.current ?? portalCtxContainer);
    if (!acquired) return;
    return () => {
      releaseToneScaleBackground();
    };
  }, [open, scaleBackground, reduced, contained, portalCtxContainer]);

  const handleBaseOpenChange = React.useCallback(
    (nextOpen: boolean, details: { reason: string; cancel: () => void }) => {
      if (nextOpen) return;
      if (closeDisabled) {
        details.cancel();
        return;
      }
      // Escape is handled deterministically via `useModalStack` so Dialog + Sheet nesting closes top-only.
      if (details.reason === "escape-key") {
        details.cancel();
        return;
      }
      if (!isTop && details.reason === "outside-press") {
        details.cancel();
        return;
      }
      if (details.reason === "outside-press" && !closeOnBackdropClick) {
        details.cancel();
        return;
      }
      handleClose();
    },
    [closeDisabled, isTop, closeOnBackdropClick, handleClose]
  );

  const layoutClass = isBottom
    ? "items-end justify-center"
    : side === "left"
      ? "justify-start"
      : "justify-end";

  const panelShapeClass = isBottom
    ? contained
      ? "max-h-[86%] w-full rounded-t-[var(--tone-radius-xl)] border-t"
      : sortedSnaps.length > 0
        ? "max-h-[calc(96dvh-var(--tone-keyboard-inset))] w-full max-w-2xl rounded-t-[var(--tone-radius-xl)] border-t"
        : "max-h-[calc(85dvh-var(--tone-keyboard-inset))] w-full max-w-2xl rounded-t-[var(--tone-radius-xl)] border-t"
    : side === "left"
      ? "h-full w-full max-w-md border-r pl-[var(--tone-safe-left)]"
      : "h-full w-full max-w-md border-l pr-[var(--tone-safe-right)]";

  const hasHeader = Boolean(title || resolvedSubtitle);

  const renderInnerContent = (forBaseDrawer: boolean) => (
    <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[inherit]">
      <ToneGlassSurfaceProvider tier="floating">
        {isBottom && (
          <div
            onPointerDown={
              !forBaseDrawer
                ? (e) => {
                    if (!reduced && (closeOnBackdropClick || sortedSnaps.length > 1)) {
                      dragControls.start(e);
                    }
                  }
                : undefined
            }
            onDoubleClick={() => {
              if (sortedSnaps.length > 1) {
                commitSnapIdx((snapIdx + 1) % sortedSnaps.length);
              }
            }}
            className="flex shrink-0 cursor-grab touch-none flex-col items-center gap-1.5 pt-2.5 pb-1 active:cursor-grabbing"
          >
            <span
              aria-hidden="true"
              className="h-1 w-9 rounded-full bg-[var(--tone-border-strong)]"
            />
            {sortedSnaps.length > 1 && (
              <div
                className="flex items-center gap-0.5"
                role="group"
                aria-label={isZh ? "抽屉高度档位" : "Sheet snap points"}
              >
                {sortedSnaps.map((snap, idx) => (
                  <button
                    key={snap}
                    type="button"
                    data-slot="sheet-snap"
                    onClick={(e) => {
                      e.stopPropagation();
                      commitSnapIdx(idx);
                    }}
                    aria-label={`${Math.round(snap * 100)}%`}
                    aria-pressed={idx === snapIdx}
                    className="tone-focus tone-touch-target group inline-flex h-8 min-w-[32px] cursor-pointer items-center justify-center rounded-full"
                  >
                    <span
                      aria-hidden="true"
                      className={toneCn(
                        "h-1.5 rounded-full transition-[width,background-color] duration-[var(--tone-dur-micro)]",
                        idx === snapIdx
                          ? "w-5 bg-[var(--tone-ink)]"
                          : "w-1.5 bg-[var(--tone-border-strong)] group-hover:bg-[var(--tone-ink-muted)]"
                      )}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        {hasHeader && (
          <div
            onPointerDown={
              !forBaseDrawer && isBottom
                ? (e) => {
                    if (
                      !reduced &&
                      (closeOnBackdropClick || sortedSnaps.length > 1) &&
                      !(e.target as HTMLElement).closest("button")
                    ) {
                      dragControls.start(e);
                    }
                  }
                : undefined
            }
            className={toneCn(
              "flex shrink-0 items-start justify-between gap-3 border-b border-[var(--tone-border)] px-5",
              isBottom ? "cursor-grab touch-none pt-2 pb-3 active:cursor-grabbing" : "py-4"
            )}
          >
            <div className="min-w-0 space-y-0.5">
              {title &&
                (forBaseDrawer ? (
                  <BaseDrawer.Title
                    id={titleId}
                    className="truncate text-[length:var(--tone-text-base)] font-semibold tracking-[var(--tone-tracking-heading)]"
                  >
                    {title}
                  </BaseDrawer.Title>
                ) : (
                  <h2
                    id={titleId}
                    className="truncate text-[length:var(--tone-text-base)] font-semibold tracking-[var(--tone-tracking-heading)]"
                  >
                    {title}
                  </h2>
                ))}
              {resolvedSubtitle &&
                (forBaseDrawer ? (
                  <BaseDrawer.Description
                    id={subtitleId}
                    className="text-[length:var(--tone-text-caption)] leading-relaxed text-[var(--tone-ink-muted)]"
                  >
                    {resolvedSubtitle}
                  </BaseDrawer.Description>
                ) : (
                  <p
                    id={subtitleId}
                    className="text-[length:var(--tone-text-caption)] leading-relaxed text-[var(--tone-ink-muted)]"
                  >
                    {resolvedSubtitle}
                  </p>
                ))}
            </div>
            <ToneButton
              variant="ghost"
              size="icon-sm"
              disabled={closeDisabled}
              onClick={() => {
                if (!closeDisabled) handleClose();
              }}
              aria-label={isZh ? "关闭抽屉" : "Close drawer"}
              className="tone-overlay-close tone-touch-target"
            >
              <X size={14} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
            </ToneButton>
          </div>
        )}
        <div
          className={toneCn(
            "tone-scrollbar tone-overscroll-contain min-h-0 flex-1 overflow-y-auto px-5 py-4",
            isBottom &&
              !footer &&
              "pb-[max(16px,calc(var(--tone-safe-bottom)+var(--tone-keyboard-inset)))]"
          )}
        >
          {children}
        </div>
        {footer && (
          <div
            className={toneCn(
              "flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[var(--tone-border)] px-5 pt-3",
              isBottom
                ? "pb-[max(16px,calc(var(--tone-safe-bottom)+var(--tone-keyboard-inset)))]"
                : "pb-[calc(0.75rem+var(--tone-safe-bottom)+var(--tone-keyboard-inset))]"
            )}
          >
            {footer}
          </div>
        )}
      </ToneGlassSurfaceProvider>
    </div>
  );

  // Client viewport drawer powered by `@base-ui/react/drawer` with native swipe, snap points & focus management
  if (useBaseDrawer) {
    const swipeDirection = side === "left" ? "left" : side === "right" ? "right" : "down";
    return (
      <>
        <span ref={portal.probeRef} style={{ display: "none" }} aria-hidden="true" />
        <BaseDrawer.Root
          open={open}
          modal={false}
          swipeDirection={swipeDirection}
          disablePointerDismissal={!closeOnBackdropClick || closeDisabled}
          snapPoints={sortedSnaps.length > 0 ? sortedSnaps : undefined}
          snapPoint={activeSnapFraction}
          onSnapPointChange={(nextSnap) => {
            if (typeof nextSnap === "number") {
              commitSnapIdx(resolveSnapIdx(nextSnap));
            }
          }}
          onOpenChange={handleBaseOpenChange}
        >
          <BaseDrawer.Portal container={portal.container}>
            <div
              data-tone-portal-layer="true"
              {...portal.attrs}
              className={portal.className || undefined}
              style={{
                display: "contents",
                ...(portal.inlineVars as React.CSSProperties),
              }}
            >
              <BaseDrawer.Backdrop
                onClick={closeOnBackdropClick && !closeDisabled ? handleClose : undefined}
                style={{
                  backgroundColor: "var(--tone-scrim)",
                  zIndex,
                }}
                className="tone-modal-scrim tone-drawer-scrim-motion fixed inset-0"
              />
              <BaseDrawer.Viewport
                style={{
                  fontFamily: "var(--tone-font-sans)",
                  zIndex,
                }}
                className={`pointer-events-none fixed inset-0 flex ${layoutClass}`}
              >
                <BaseDrawer.Popup
                  ref={panelRef}
                  role={role}
                  aria-modal="true"
                  aria-labelledby={titleId}
                  aria-label={titleId ? undefined : isZh ? "抽屉" : "Sheet"}
                  aria-describedby={resolvedDescribedBy}
                  data-tone-glass-host=""
                  data-tone-glass-surface="true"
                  data-snap-point={
                    activeSnapFraction !== undefined ? String(activeSnapFraction) : undefined
                  }
                  style={
                    {
                      zIndex,
                      ...(isBottom
                        ? {
                            "--tone-parent-radius": "22px",
                            "--tone-parent-pad": "12px",
                            "--tone-radius-concentric": "10px",
                          }
                        : {}),
                      ...(isBottom && sortedSnaps.length > 0
                        ? { height: `${Math.round(sortedSnaps[sortedSnaps.length - 1]! * 100)}dvh` }
                        : {}),
                    } as React.CSSProperties
                  }
                  className={toneCn(
                    "tone-glass-floating tone-drawer-motion pointer-events-auto relative flex flex-col overflow-visible text-[var(--tone-ink)] outline-none focus-visible:shadow-[var(--tone-shadow-focus)]",
                    panelShapeClass,
                    className
                  )}
                >
                  <BaseDrawer.Content className="flex min-h-0 flex-1 flex-col">
                    {renderInnerContent(true)}
                  </BaseDrawer.Content>
                </BaseDrawer.Popup>
              </BaseDrawer.Viewport>
            </div>
          </BaseDrawer.Portal>
        </BaseDrawer.Root>
      </>
    );
  }

  // Contained / SSR inline fallback preserves semantic sheet markup and snap attributes cleanly
  const initialMotion = reduced
    ? { opacity: 0 }
    : isBottom
      ? { y: "100%", opacity: 0.92 }
      : side === "left"
        ? { x: "-100%" }
        : { x: "100%" };

  const animateMotion = reduced
    ? { opacity: 1 }
    : isBottom
      ? {
          y: 0,
          opacity: 1,
          ...(activeSnapFraction !== undefined
            ? { height: `${Math.round(activeSnapFraction * 100)}dvh` }
            : {}),
        }
      : { x: 0 };

  const exitTx = resolveToneTransition(
    { duration: TONE_DURATIONS.surface, ease: TONE_EASE_DRAWER },
    motionMode
  );
  const backdropEnterTx = resolveToneTransition(
    { duration: TONE_DURATIONS.surface, ease: TONE_EASE_OUT },
    motionMode
  );
  const backdropExitTx = resolveToneTransition(
    { duration: TONE_DURATIONS.control, ease: TONE_EASE_OUT },
    motionMode
  );
  const panelEnterTx = resolveToneTransition(
    sortedSnaps.length > 0
      ? TONE_SPRING_FLUID
      : { duration: TONE_DURATIONS.sheet, ease: TONE_EASE_DRAWER },
    motionMode
  );

  const exitMotion = reduced
    ? { opacity: 0, transition: exitTx }
    : isBottom
      ? { y: "100%", opacity: 0.85, transition: exitTx }
      : side === "left"
        ? { x: "-100%", transition: exitTx }
        : { x: "100%", transition: exitTx };

  const sheetLayer = (
    <AnimatePresence>
      {open && (
        <motion.div
          key="tone-sheet-backdrop"
          role={role}
          aria-modal="true"
          aria-labelledby={titleId}
          aria-label={titleId ? undefined : isZh ? "抽屉" : "Sheet"}
          aria-describedby={resolvedDescribedBy}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: backdropExitTx,
          }}
          transition={backdropEnterTx}
          onClick={closeOnBackdropClick && !closeDisabled ? handleClose : undefined}
          style={{
            backgroundColor: "var(--tone-scrim)",
            fontFamily: "var(--tone-font-sans)",
            zIndex: contained ? 40 : zIndex,
          }}
          className={`tone-modal-scrim ${contained ? "absolute" : "fixed"} inset-0 flex ${layoutClass}`}
        >
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            data-tone-glass-host=""
            data-tone-glass-surface="true"
            data-snap-point={
              activeSnapFraction !== undefined ? String(activeSnapFraction) : undefined
            }
            style={
              isBottom
                ? ({
                    "--tone-parent-radius": "22px",
                    "--tone-parent-pad": "12px",
                    "--tone-radius-concentric": "10px",
                  } as React.CSSProperties)
                : undefined
            }
            initial={initialMotion}
            animate={animateMotion}
            exit={exitMotion}
            transition={panelEnterTx}
            drag={
              isBottom && !reduced && (closeOnBackdropClick || sortedSnaps.length > 1) ? "y" : false
            }
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={sortedSnaps.length > 1 ? { top: -240, bottom: 0 } : { top: 0 }}
            dragElastic={{ top: sortedSnaps.length > 1 ? 0.2 : 0.05, bottom: 0.45 }}
            dragSnapToOrigin
            onDragEnd={(_, info) => {
              if (!isBottom) return;
              const projected = info.offset.y + info.velocity.y * 0.12;
              if (sortedSnaps.length > 1) {
                if (
                  (projected < -60 || info.velocity.y < -420) &&
                  snapIdx < sortedSnaps.length - 1
                ) {
                  commitSnapIdx(snapIdx + 1);
                  return;
                }
                if (projected > 60 || info.velocity.y > 420) {
                  if (snapIdx > 0) {
                    commitSnapIdx(snapIdx - 1);
                    return;
                  }
                  if (
                    closeOnBackdropClick &&
                    !closeDisabled &&
                    (projected > 100 || info.velocity.y > 500)
                  ) {
                    handleClose();
                    return;
                  }
                }
                return;
              }
              if (
                closeOnBackdropClick &&
                !closeDisabled &&
                (projected > 90 || info.velocity.y > 460)
              ) {
                handleClose();
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className={toneCn(
              "tone-glass-floating relative flex flex-col overflow-visible text-[var(--tone-ink)] outline-none focus-visible:shadow-[var(--tone-shadow-focus)]",
              panelShapeClass,
              className
            )}
          >
            {renderInnerContent(false)}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (contained) {
    return sheetLayer;
  }

  return <TonePortal viewport>{sheetLayer}</TonePortal>;
}

export const Sheet = ToneSheet;
