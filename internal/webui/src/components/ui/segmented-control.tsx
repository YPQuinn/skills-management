"use client";
/* @tone-ui-primitive */

import { LayoutGroup, motion } from "motion/react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { type ToneLocale, triggerToneSound } from "@/lib/tone-format";
import { resolveToneTransition, TONE_PRESS, TONE_SPRING_SNAPPY } from "@/lib/tone-motion";
import {
  mergeRefs,
  triggerToneHaptic,
  useToneLocale,
  useToneMotionMode,
  useTonePillScrub,
} from "@/lib/tone-runtime";

export interface ToneSegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export function ToneSegmentedControl<T extends string>({
  ref,
  options,
  value: controlledValue,
  defaultValue,
  onChange,
  size = "sm",
  fullWidth = false,
  haptic = true,
  sound = true,
  ariaLabel,
  "aria-label": ariaLabelAttr,
  locale: localeProp,
  className = "",
}: {
  ref?: React.Ref<HTMLDivElement>;
  options: ReadonlyArray<ToneSegmentedOption<T>>;
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  size?: "sm" | "md";
  fullWidth?: boolean;
  haptic?: boolean;
  sound?: boolean;
  ariaLabel?: string;
  "aria-label"?: string;
  locale?: ToneLocale;
  className?: string;
}) {
  const locale = useToneLocale(localeProp);
  const isZh = locale === "zh";
  const resolvedAriaLabel = ariaLabelAttr ?? ariaLabel ?? (isZh ? "分段控制" : "Segmented control");
  const segId = React.useId();
  const motionMode = useToneMotionMode();
  const reduced = motionMode !== "normal";
  const pillRadiusClass = "rounded-[var(--tone-radius-pill)]";

  const isControlled = controlledValue !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = React.useState<T | undefined>(
    () => defaultValue ?? options[0]?.value
  );
  const value = isControlled ? controlledValue : (uncontrolledValue ?? options[0]?.value);

  const [hoveredVal, setHoveredVal] = React.useState<string | null>(null);
  const [pressedVal, setPressedVal] = React.useState<string | null>(null);

  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const triggerBloomRef = React.useRef<() => void>(() => {});

  React.useEffect(() => {
    if (pressedVal === null) return;
    const clear = () => setPressedVal(null);
    window.addEventListener("pointerup", clear, { passive: true });
    window.addEventListener("pointercancel", clear, { passive: true });
    return () => {
      window.removeEventListener("pointerup", clear);
      window.removeEventListener("pointercancel", clear);
    };
  }, [pressedVal]);

  const selectValue = React.useCallback(
    (nextVal: T, withBloom = true) => {
      if (nextVal === value) return;
      if (haptic) triggerToneHaptic("selection");
      if (sound) triggerToneSound("tick");
      if (withBloom) triggerBloomRef.current();
      if (!isControlled) setUncontrolledValue(nextVal);
      onChange?.(nextVal);
    },
    [haptic, isControlled, onChange, sound, value]
  );

  const scrub = useTonePillScrub<T>({
    items: options,
    activeValue: value,
    enabled: !reduced,
    hostRef,
    itemRefs: tabRefs,
    onSelect: (next) => selectValue(next, false),
    glintSelector: "[data-tone-glass-highlight]",
    thresholdPx: 6,
    glideBloomMs: 220,
    glideReleaseMs: 160,
    scaleMode: "flat",
  });
  triggerBloomRef.current = scrub.triggerGlideBloom;

  const springTx = resolveToneTransition(TONE_SPRING_SNAPPY, motionMode);
  const padClass =
    size === "sm"
      ? "h-[var(--tone-control-h-sm)] px-3.5 text-[length:var(--tone-text-sm)]"
      : "h-[var(--tone-control-h-md)] px-4 text-[length:var(--tone-text-caption)]";

  const enabledIndices = options.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (enabledIndices.length === 0) return;
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      const pos = enabledIndices.indexOf(idx);
      nextIdx = enabledIndices[(pos + 1) % enabledIndices.length] ?? null;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      const pos = enabledIndices.indexOf(idx);
      nextIdx = enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length] ?? null;
    } else if (e.key === "Home") {
      nextIdx = enabledIndices[0] ?? null;
    } else if (e.key === "End") {
      nextIdx = enabledIndices[enabledIndices.length - 1] ?? null;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      const target = options[nextIdx];
      if (target && !target.disabled) {
        selectValue(target.value);
        tabRefs.current[nextIdx]?.focus();
      }
    }
  };

  const hasActive = options.some((o) => o.value === value && !o.disabled);
  const firstEnabledIdx = enabledIndices[0] ?? 0;

  const radioButtons = options.map((opt, idx) => {
    const active = opt.value === value;
    const hovered = hoveredVal === opt.value && !active && !opt.disabled && !scrub.isScrubbing;
    const isFocusable = active || (!hasActive && idx === firstEnabledIdx);
    return (
      <button
        key={opt.value}
        ref={(el) => {
          tabRefs.current[idx] = el;
        }}
        type="button"
        role="radio"
        tabIndex={opt.disabled ? -1 : isFocusable ? 0 : -1}
        disabled={opt.disabled}
        aria-checked={active}
        onMouseEnter={() => {
          if (!opt.disabled) setHoveredVal(opt.value);
        }}
        onPointerDown={(e) => {
          if (opt.disabled || e.button !== 0) return;
          setPressedVal(opt.value);
          if (!reduced) {
            scrub.startScrub(e, e.currentTarget);
          }
        }}
        onKeyDown={(e) => handleKeyDown(e, idx)}
        onClick={() => {
          if (scrub.shouldSuppressClick()) return;
          if (!opt.disabled) selectValue(opt.value);
        }}
        className={toneCn(
          "tone-focus relative inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors duration-[var(--tone-dur-micro)] ease-[var(--tone-ease-out)]",
          pillRadiusClass,
          fullWidth && "min-w-0 flex-1",
          active
            ? "text-[var(--tone-ink)]"
            : "text-[var(--tone-ink-secondary)] hover:text-[var(--tone-ink)]",
          opt.disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer",
          padClass
        )}
      >
        {hovered && (
          <motion.span
            layoutId={`${segId}-hover`}
            layoutDependency={hoveredVal}
            transition={springTx}
            className={toneCn(
              "pointer-events-none absolute inset-0 bg-[var(--tone-bg-hover)]",
              pillRadiusClass
            )}
          />
        )}
        {active && !scrub.isScrubbing && (
          <motion.span
            layoutId={`${segId}-active`}
            layoutDependency={value}
            animate={
              !reduced && scrub.gliding ? { scaleX: 1.06, scaleY: 1.12 } : { scaleX: 1, scaleY: 1 }
            }
            transition={springTx}
            data-tone-glass-highlight=""
            data-gliding={!reduced && scrub.gliding ? "true" : undefined}
            aria-hidden="true"
            className={toneCn(
              "tone-glass-pill-active pointer-events-none absolute inset-0",
              pillRadiusClass
            )}
          />
        )}
        <span
          style={{
            transform:
              !reduced && pressedVal === opt.value ? `scale(${TONE_PRESS.control})` : undefined,
          }}
          className={toneCn(
            "relative z-20 inline-flex items-center gap-1.5 transition-transform",
            pressedVal === opt.value
              ? "duration-[var(--tone-dur-press-in)] ease-[var(--tone-ease-out)]"
              : "duration-[var(--tone-dur-press-out)] ease-[var(--tone-ease-press-release)]"
          )}
        >
          {opt.icon}
          <span className="inline-grid">
            <span
              aria-hidden="true"
              className="invisible col-start-1 row-start-1 font-semibold select-none"
            >
              {opt.label}
            </span>
            <span
              className={toneCn(
                "col-start-1 row-start-1",
                active ? "font-semibold" : "font-medium"
              )}
            >
              {opt.label}
            </span>
          </span>
        </span>
      </button>
    );
  });

  return (
    <LayoutGroup id={segId}>
      <div
        ref={mergeRefs(hostRef, ref)}
        role="radiogroup"
        aria-label={resolvedAriaLabel}
        data-tone-glass-host=""
        data-tone-glass-gliding={!reduced && scrub.gliding ? "true" : undefined}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse") scrub.updateGlint(e.clientX, e.clientY, "0.75");
        }}
        onPointerLeave={() => {
          setHoveredVal(null);
          scrub.clearGlint();
        }}
        style={{ fontFamily: "var(--tone-font-sans)" }}
        className={toneCn(
          "relative isolate max-w-full touch-pan-y items-center gap-1 overflow-visible bg-transparent py-0.5 select-none",
          pillRadiusClass,
          fullWidth ? "flex w-full" : "inline-flex",
          className
        )}
      >
        {scrub.isScrubbing && (
          <span
            ref={scrub.scrubPillRef}
            data-tone-glass-highlight=""
            data-gliding="true"
            aria-hidden="true"
            style={scrub.initialScrubStyle}
            className={toneCn(
              "tone-glass-pill-active pointer-events-none absolute inset-y-0.5 left-0 z-30",
              pillRadiusClass
            )}
          />
        )}
        {radioButtons}
      </div>
    </LayoutGroup>
  );
}

export const SegmentedControl = ToneSegmentedControl;
export type SegmentedOption<T extends string> = ToneSegmentedOption<T>;
