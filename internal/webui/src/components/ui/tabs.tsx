"use client";
/* @tone-ui-primitive */

import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { LayoutGroup, motion } from "motion/react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { type ToneLocale, triggerToneSound } from "@/lib/tone-format";
import { resolveToneTransition, TONE_SPRING_SNAPPY } from "@/lib/tone-motion";
import {
  mergeRefs,
  triggerToneHaptic,
  useToneLocale,
  useToneMotionMode,
  useToneMotionTransition,
  useTonePillScrub,
} from "@/lib/tone-runtime";

export interface ToneTabItem<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
  disabled?: boolean;
}

export interface ToneTabPanelProps {
  value: string;
  keepMounted?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Accessible tab panel wired to `@base-ui/react/tabs` (`role="tabpanel"`, `aria-labelledby`).
 * Place inside `<ToneTabs>` as children for full tab-to-panel ARIA linkage.
 */
export function ToneTabPanel({
  value,
  keepMounted = false,
  className = "",
  children,
}: ToneTabPanelProps) {
  return (
    <BaseTabs.Panel
      value={value}
      keepMounted={keepMounted}
      className={toneCn("tone-focus min-w-0 flex-1 outline-none", className)}
    >
      {children}
    </BaseTabs.Panel>
  );
}

/**
 * Unified Tone UI tab switcher built on `@base-ui/react/tabs`.
 * Enforces one signature visual language across all orientations and sizes:
 * a zero-track airy liquid droplet glass capsule with pointer specular glint,
 * gliding droplet refraction, drag-to-scrub physics, and automatic solid fallback.
 */
export function ToneTabs<T extends string>({
  ref,
  items,
  value: controlledValue,
  defaultValue,
  onChange,
  orientation = "horizontal",
  size = "sm",
  sound = true,
  ariaLabel,
  "aria-label": ariaLabelAttr,
  locale: localeProp,
  className = "",
  rootClassName = "",
  children,
}: {
  ref?: React.Ref<HTMLDivElement>;
  items: ReadonlyArray<ToneTabItem<T>>;
  value?: T;
  defaultValue?: T;
  onChange?: (val: T) => void;
  orientation?: "horizontal" | "vertical";
  size?: "sm" | "md";
  sound?: boolean;
  ariaLabel?: string;
  "aria-label"?: string;
  locale?: ToneLocale;
  className?: string;
  rootClassName?: string;
  children?: React.ReactNode;
}) {
  const locale = useToneLocale(localeProp);
  const isZh = locale === "zh";
  const resolvedAriaLabel = ariaLabelAttr ?? ariaLabel ?? (isZh ? "标签页" : "Tabs");
  const tabId = React.useId();
  const motionMode = useToneMotionMode();
  const reduced = motionMode !== "normal";
  const springTx = useToneMotionTransition(TONE_SPRING_SNAPPY);
  const isVertical = orientation === "vertical";

  const [hoveredVal, setHoveredVal] = React.useState<string | null>(null);
  const [uncontrolledValue, setUncontrolledValue] = React.useState<T | undefined>(
    () => defaultValue ?? items[0]?.value
  );
  const isControlled = controlledValue !== undefined;
  const value = isControlled ? controlledValue : (uncontrolledValue ?? items[0]?.value);

  const listRef = React.useRef<HTMLDivElement | null>(null);
  const tabRefs = React.useRef<Array<HTMLElement | null>>([]);
  const triggerBloomRef = React.useRef<() => void>(() => {});

  const handleSelect = React.useCallback(
    (next: T, withBloom = true) => {
      if (next === value) return;
      triggerToneHaptic("selection");
      if (sound) triggerToneSound("tick");
      if (withBloom) triggerBloomRef.current();
      if (!isControlled) setUncontrolledValue(next);
      onChange?.(next);
    },
    [isControlled, onChange, sound, value]
  );

  const scrub = useTonePillScrub<T>({
    items,
    activeValue: value,
    enabled: !isVertical && !reduced,
    hostRef: listRef,
    itemRefs: tabRefs,
    onSelect: (next) => handleSelect(next, false),
    glintSelector: "[data-tone-glass-highlight]",
    thresholdPx: 6,
    glideBloomMs: 240,
    glideReleaseMs: 160,
    scaleMode: "flat",
  });
  triggerBloomRef.current = scrub.triggerGlideBloom;

  const hasChildren = React.Children.count(children) > 0;
  const rootLayoutClass = toneCn(
    hasChildren &&
      (isVertical ? "flex flex-col gap-4 sm:flex-row sm:items-start" : "flex flex-col gap-3"),
    rootClassName
  );

  const capsuleRadiusClass = "rounded-[var(--tone-radius-pill)]";
  const padClass =
    size === "sm"
      ? "h-[var(--tone-control-h-sm)] px-3.5 text-[length:var(--tone-text-sm)]"
      : "h-[var(--tone-control-h-md)] px-4 text-[length:var(--tone-text-caption)]";
  const bloomSpringTx = resolveToneTransition(TONE_SPRING_SNAPPY, motionMode);

  return (
    <LayoutGroup id={tabId}>
      <BaseTabs.Root
        ref={ref}
        value={value}
        orientation={orientation}
        onValueChange={(next) => {
          if (scrub.shouldSuppressClick()) return;
          if (typeof next === "string") {
            handleSelect(next as T);
          }
        }}
        className={rootLayoutClass || undefined}
      >
        <BaseTabs.List
          ref={mergeRefs(listRef)}
          aria-label={resolvedAriaLabel}
          data-glass-host=""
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
            "relative isolate inline-flex max-w-full gap-1 overflow-visible bg-transparent py-0.5 select-none",
            capsuleRadiusClass,
            isVertical ? "shrink-0 flex-col items-stretch" : "touch-pan-y items-center",
            className
          )}
        >
          {scrub.isScrubbing && !isVertical && (
            <span
              ref={scrub.scrubPillRef}
              data-glass-highlight=""
              data-tone-glass-highlight=""
              data-gliding="true"
              aria-hidden="true"
              style={scrub.initialScrubStyle}
              className={toneCn(
                "tone-glass-pill-active pointer-events-none absolute inset-y-0.5 left-0 z-30",
                capsuleRadiusClass
              )}
            />
          )}
          {items.map((item, idx) => {
            const active = item.value === value;
            const hovered =
              hoveredVal === item.value && !active && !item.disabled && !scrub.isScrubbing;
            return (
              <BaseTabs.Tab
                key={item.value}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                value={item.value}
                disabled={item.disabled}
                onMouseEnter={() => {
                  if (!item.disabled) setHoveredVal(item.value);
                }}
                onPointerDown={(e) => {
                  if (item.disabled || isVertical || reduced) return;
                  scrub.startScrub(e, e.currentTarget);
                }}
                className={toneCn(
                  "tone-focus relative inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-[var(--tone-dur-micro)]",
                  capsuleRadiusClass,
                  isVertical ? "justify-between text-left" : "justify-center",
                  active
                    ? "text-[var(--tone-ink)]"
                    : "text-[var(--tone-ink-secondary)] hover:text-[var(--tone-ink)]",
                  item.disabled
                    ? "cursor-not-allowed text-[var(--tone-ink-disabled)]"
                    : "cursor-pointer",
                  padClass
                )}
              >
                {hovered && (
                  <motion.span
                    layoutId={`${tabId}-seg-hover`}
                    layoutDependency={hoveredVal}
                    transition={springTx}
                    className={toneCn(
                      "pointer-events-none absolute inset-0 bg-[var(--tone-bg-hover)]",
                      capsuleRadiusClass
                    )}
                  />
                )}
                {active && !scrub.isScrubbing && (
                  <motion.span
                    layoutId={`${tabId}-active`}
                    layoutDependency={value}
                    animate={
                      !reduced && scrub.gliding
                        ? { scaleX: 1.06, scaleY: 1.12 }
                        : { scaleX: 1, scaleY: 1 }
                    }
                    transition={bloomSpringTx}
                    data-glass-highlight=""
                    data-tone-glass-highlight=""
                    data-gliding={!reduced && scrub.gliding ? "true" : undefined}
                    aria-hidden="true"
                    className={toneCn(
                      "tone-glass-pill-active pointer-events-none absolute inset-0",
                      capsuleRadiusClass
                    )}
                  />
                )}
                <span className="relative z-20 inline-flex items-center gap-1.5">
                  {item.icon}
                  <span className="inline-grid">
                    <span
                      aria-hidden="true"
                      className="invisible col-start-1 row-start-1 font-semibold select-none"
                    >
                      {item.label}
                    </span>
                    <span
                      className={toneCn(
                        "col-start-1 row-start-1",
                        active ? "font-semibold" : "font-medium"
                      )}
                    >
                      {item.label}
                    </span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="tone-tabular rounded-[var(--tone-radius-pill)] bg-[var(--tone-bg-muted)] px-1.5 py-0.5 text-[length:var(--tone-text-xs)] font-medium text-[var(--tone-ink-secondary)]">
                      {item.badge}
                    </span>
                  )}
                </span>
              </BaseTabs.Tab>
            );
          })}
        </BaseTabs.List>
        {children}
      </BaseTabs.Root>
    </LayoutGroup>
  );
}

export const Tabs = ToneTabs;
export const TabPanel = ToneTabPanel;
export type TabItem<T extends string> = ToneTabItem<T>;
export type TabPanelProps = ToneTabPanelProps;
