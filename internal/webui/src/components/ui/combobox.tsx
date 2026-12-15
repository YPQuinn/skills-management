"use client";
/* @tone-ui-primitive */

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { useVirtualizer } from "@tanstack/react-virtual";
import { AlertCircle, Check, ChevronDown, Plus, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import type { ToneLocale } from "@/lib/tone-format";
import { TONE_ICON_STROKE } from "@/components/ui/icons";
import { resolveToneTransition, TONE_EXIT_TRANSITION, TONE_SPRING_SNAPPY } from "@/lib/tone-motion";
import { useModalStack, useToneBasePortal } from "@/lib/tone-portal";
import {
  isImeComposing,
  mergeRefs,
  ToneGlassSurfaceProvider,
  useIsomorphicLayoutEffect,
  useToneIsMobile,
  useToneLocale,
  useToneMotionMode,
} from "@/lib/tone-runtime";
import { ToneCheckboxIndicator } from "@/components/ui/checkbox";
import { useToneFieldContext, useToneFormError } from "@/components/ui/field";
import { ToneKbd } from "@/components/ui/kbd";
import { ToneCollapse } from "@/components/ui/presence";
import { ToneSheet } from "@/components/ui/sheet";
import { ToneSpinner } from "@/components/ui/spinner";

export interface ToneComboboxOption {
  value: string;
  label: string;
  group?: string;
  description?: string;
  disabled?: boolean;
  count?: number;
  icon?: React.ReactNode;
}

export interface ToneComboboxProps {
  options: ReadonlyArray<ToneComboboxOption>;
  value?: string | string[];
  defaultValue?: string | string[];
  onChange?: (value: string | string[]) => void;
  multiple?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyLabel?: string;
  /** Async / remote search state indicator inside search header. */
  loading?: boolean;
  /** Invoked whenever the user types in the search box (enables remote async filtering). */
  onSearch?: (query: string) => void;
  /** Whether to filter `options` locally by query (defaults to `true` unless `onSearch` is provided). */
  shouldFilter?: boolean;
  /** Allow creating a new option when query does not match any existing option. */
  creatable?: boolean;
  /** Handler called when user creates a new option in `creatable` mode. */
  onCreate?: (label: string) => void;
  /** Maximum selected chips shown inline before collapsing into a `+N` counter badge (default `3`). */
  maxVisibleTags?: number;
  /** Match floating menu width to the trigger width (default `true`). */
  matchWidth?: boolean;
  size?: "sm" | "md" | "lg";
  mobileSheet?: boolean;
  mobileTitle?: string;
  forceMobileSheet?: boolean;
  label?: string;
  id?: string;
  name?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string | boolean | null;
  locale?: ToneLocale;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  "aria-describedby"?: string;
  "aria-labelledby"?: string;
  "aria-required"?: React.AriaAttributes["aria-required"];
  className?: string;
}

function VirtualizedComboboxItems({
  items,
  selectedValues,
  multiple,
}: {
  items: ReadonlyArray<ToneComboboxOption>;
  selectedValues: ReadonlyArray<string>;
  multiple: boolean;
}) {
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  // oxlint-disable-next-line react/incompatible-library
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (i) => (items[i]?.description ? 48 : 34),
    overscan: 8,
  });

  return (
    <div ref={scrollRef} className="tone-scrollbar max-h-56 overflow-y-auto p-1">
      <div
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          position: "relative",
          width: "100%",
        }}
      >
        {virtualizer.getVirtualItems().map((vRow) => {
          const opt = items[vRow.index]!;
          const active = selectedValues.includes(opt.value);
          return (
            <div
              key={opt.value}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                transform: `translateY(${vRow.start}px)`,
              }}
            >
              <BaseCombobox.Item
                value={opt.value}
                disabled={opt.disabled}
                className={toneCn(
                  "tone-focus flex w-full items-center justify-between gap-2 rounded-[var(--tone-radius-sm)] px-2 py-1.5 text-left text-[length:var(--tone-text-caption)] text-[var(--tone-ink)] transition-colors duration-[var(--tone-dur-instant)] ease-[var(--tone-ease-out)] data-[highlighted]:bg-[var(--tone-bg-hover)]",
                  active && !multiple && "font-medium",
                  opt.disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer"
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {multiple && <ToneCheckboxIndicator checked={active} />}
                  {opt.icon}
                  <span className="min-w-0">
                    <span className="block truncate">{opt.label}</span>
                    {opt.description && (
                      <span className="block truncate text-[length:var(--tone-text-sm)] font-normal text-[var(--tone-ink-muted)]">
                        {opt.description}
                      </span>
                    )}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  {opt.count !== undefined && (
                    <span className="tone-tabular text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
                      {opt.count}
                    </span>
                  )}
                  {!multiple && active && (
                    <Check
                      size={14}
                      strokeWidth={TONE_ICON_STROKE}
                      absoluteStrokeWidth
                      className="shrink-0 text-[var(--tone-ink)]"
                    />
                  )}
                </span>
              </BaseCombobox.Item>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const ToneCombobox = React.forwardRef<HTMLButtonElement, ToneComboboxProps>(
  function ToneCombobox(
    {
      options,
      value: controlledValue,
      defaultValue,
      onChange,
      multiple = false,
      placeholder,
      searchPlaceholder,
      emptyLabel,
      loading = false,
      onSearch,
      shouldFilter,
      creatable = false,
      onCreate,
      maxVisibleTags = 3,
      matchWidth,
      size = "md",
      mobileSheet = true,
      mobileTitle,
      forceMobileSheet = false,
      label,
      id: idProp,
      name,
      disabled: disabledProp,
      required: requiredProp,
      error,
      locale: localeProp,
      "aria-invalid": ariaInvalidProp,
      "aria-describedby": ariaDescribedbyProp,
      "aria-labelledby": ariaLabelledbyProp,
      "aria-required": ariaRequiredProp,
      className = "",
    },
    forwardedRef
  ) {
    const locale = useToneLocale(localeProp);
    const isZh = locale === "zh";
    const fieldCtx = useToneFieldContext();
    const triggerAnchorRef = React.useRef<HTMLDivElement | null>(null);
    const portal = useToneBasePortal(triggerAnchorRef);
    const resolvedName = name ?? fieldCtx?.name;
    const formError = useToneFormError(resolvedName);
    const effectiveId = idProp ?? fieldCtx?.controlId;
    const effectiveDisabled = Boolean(disabledProp ?? fieldCtx?.disabled);
    const effectiveRequired = Boolean(requiredProp ?? fieldCtx?.required);
    const inheritedError = fieldCtx ? null : formError;
    const resolvedPlaceholder = placeholder ?? (isZh ? "请选择..." : "Select...");
    const resolvedSearchPlaceholder = searchPlaceholder ?? (isZh ? "筛选..." : "Filter...");
    const resolvedEmptyLabel = emptyLabel ?? (isZh ? "无匹配项" : "No matches");

    const isControlled = controlledValue !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = React.useState<string | string[]>(() =>
      defaultValue !== undefined ? defaultValue : multiple ? [] : ""
    );
    const value = isControlled ? controlledValue : uncontrolledValue;

    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState("");
    const [highlightedIdx, setHighlightedIdx] = React.useState<number>(0);
    const lastNavDirRef = React.useRef<1 | -1>(1);
    const searchInputRef = React.useRef<HTMLInputElement | null>(null);
    const triggerBtnRef = React.useRef<HTMLButtonElement | null>(null);
    const listboxId = React.useId();
    const errorId = React.useId();
    const isMobile = useToneIsMobile();
    const motionMode = useToneMotionMode();
    const useSheet = forceMobileSheet || (isMobile && mobileSheet);
    const sheetTitle = mobileTitle ?? label ?? resolvedPlaceholder;
    const resolvedLabelledBy = ariaLabelledbyProp ?? (label ? undefined : fieldCtx?.labelId);

    const isAriaInvalid = ariaInvalidProp === true || ariaInvalidProp === "true";
    const hasError =
      Boolean(error) || isAriaInvalid || Boolean(fieldCtx?.invalid) || Boolean(inheritedError);
    const errorMessage =
      typeof error === "string" && error.length > 0
        ? error
        : error === false
          ? null
          : inheritedError;
    const showInlineError = Boolean(errorMessage && !fieldCtx?.errorMessage);
    const lastErrorRef = React.useRef<string | null>(errorMessage ?? null);
    if (showInlineError && errorMessage) {
      lastErrorRef.current = errorMessage;
    }
    const renderedError = showInlineError ? errorMessage : lastErrorRef.current;
    const describedBy =
      [
        ariaDescribedbyProp,
        fieldCtx?.descriptionId,
        fieldCtx?.errorId,
        errorMessage ? errorId : undefined,
      ]
        .filter(Boolean)
        .join(" ") || undefined;

    const resolvedMatchWidth = matchWidth ?? true;
    const closeMenu = React.useCallback(() => setOpen(false), []);
    const closeAndRestoreFocus = React.useCallback(() => {
      setOpen(false);
      if (typeof window !== "undefined") {
        window.requestAnimationFrame(() => {
          triggerBtnRef.current?.focus();
        });
      }
    }, []);
    const { zIndex } = useModalStack(open && !useSheet, closeAndRestoreFocus, "floating");

    const selectedValues = React.useMemo(
      () => (Array.isArray(value) ? value : value ? [value] : []),
      [value]
    );

    const optionByValue = React.useMemo(() => new Map(options.map((o) => [o.value, o])), [options]);

    const localFilter = shouldFilter ?? !onSearch;
    const filtered = React.useMemo(() => {
      if (!localFilter) return options;
      const q = query.trim().toLowerCase();
      return options.filter(
        (o) =>
          !q ||
          o.label.toLowerCase().includes(q) ||
          (o.group?.toLowerCase().includes(q) ?? false) ||
          (o.description?.toLowerCase().includes(q) ?? false)
      );
    }, [options, query, localFilter]);

    const groupedFiltered = React.useMemo(() => {
      const map = new Map<string, ToneComboboxOption[]>();
      for (const opt of filtered) {
        const g = opt.group ?? "";
        const list = map.get(g) ?? [];
        list.push(opt);
        map.set(g, list);
      }
      return Array.from(map.entries());
    }, [filtered]);

    const flatSheetOptions = React.useMemo(
      () => groupedFiltered.flatMap(([, entries]) => entries),
      [groupedFiltered]
    );
    const [sheetActiveIdx, setSheetActiveIdx] = React.useState(0);
    const sheetOptRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

    React.useEffect(() => {
      if (!open || !useSheet) return;
      const firstEnabled = flatSheetOptions.findIndex((o) => !o.disabled);
      setSheetActiveIdx(Math.max(0, firstEnabled));
    }, [open, useSheet, flatSheetOptions]);

    const hasGroups = groupedFiltered.some(([g]) => g.length > 0);
    const shouldVirtualize = !hasGroups && filtered.length > 60;

    const trimmedQuery = query.trim();
    const canCreate =
      creatable &&
      trimmedQuery.length > 0 &&
      !options.some(
        (o) =>
          o.label.toLowerCase() === trimmedQuery.toLowerCase() ||
          o.value.toLowerCase() === trimmedQuery.toLowerCase()
      );

    const handleQueryInput = (next: string) => {
      setQuery(next);
      onSearch?.(next);
    };

    useIsomorphicLayoutEffect(() => {
      if (!open || useSheet) return;
      const current = filtered[highlightedIdx];
      if (!current?.disabled) return;
      if (!filtered.some((o) => !o.disabled)) return;
      const inputEl = searchInputRef.current;
      if (!inputEl) return;
      inputEl.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: lastNavDirRef.current > 0 ? "ArrowDown" : "ArrowUp",
          bubbles: true,
          cancelable: true,
        })
      );
    }, [open, useSheet, highlightedIdx, filtered]);

    const commitValue = React.useCallback(
      (next: string | string[]) => {
        if (!isControlled) setUncontrolledValue(next);
        onChange?.(next);
      },
      [isControlled, onChange]
    );

    const toggleVal = (val: string) => {
      if (effectiveDisabled) return;
      const targetOpt = optionByValue.get(val);
      if (targetOpt?.disabled) return;
      if (multiple) {
        const next = selectedValues.includes(val)
          ? selectedValues.filter((v) => v !== val)
          : [...selectedValues, val];
        commitValue(next);
      } else {
        commitValue(val);
        closeAndRestoreFocus();
      }
    };

    const handleCreate = () => {
      if (!canCreate || effectiveDisabled) return;
      onCreate?.(trimmedQuery);
      if (multiple) {
        if (!selectedValues.includes(trimmedQuery)) {
          commitValue([...selectedValues, trimmedQuery]);
        }
      } else {
        commitValue(trimmedQuery);
        closeAndRestoreFocus();
      }
      setQuery("");
    };

    const selectedOptions = React.useMemo(
      () => selectedValues.map((v) => optionByValue.get(v) ?? { value: v, label: v }),
      [optionByValue, selectedValues]
    );

    const visibleSelectedTags =
      multiple && maxVisibleTags > 0 && selectedOptions.length > maxVisibleTags
        ? selectedOptions.slice(0, maxVisibleTags)
        : selectedOptions;
    const hiddenSelectedTags =
      multiple && maxVisibleTags > 0 && selectedOptions.length > maxVisibleTags
        ? selectedOptions.slice(maxVisibleTags)
        : [];

    const handleBaseOpenChange = React.useCallback(
      (nextOpen: boolean, details: { reason: string }) => {
        setOpen(nextOpen);
        if (!nextOpen) {
          setQuery("");
          if (details.reason === "escape-key" || details.reason === "item-press") {
            if (typeof window !== "undefined") {
              window.requestAnimationFrame(() => {
                triggerBtnRef.current?.focus();
              });
            }
          }
        }
      },
      []
    );

    const handleBaseValueChange = React.useCallback(
      (nextVal: string | string[] | null) => {
        if (effectiveDisabled) return;
        if (multiple) {
          const arr = Array.isArray(nextVal) ? nextVal : nextVal ? [nextVal] : [];
          commitValue(arr);
        } else {
          const single = typeof nextVal === "string" ? nextVal : "";
          commitValue(single);
          closeAndRestoreFocus();
        }
      },
      [effectiveDisabled, multiple, commitValue, closeAndRestoreFocus]
    );

    const minHeightVar =
      size === "sm"
        ? "var(--tone-control-h-sm)"
        : size === "lg"
          ? "var(--tone-control-h-lg)"
          : "var(--tone-control-h-md)";
    const textSizeClass =
      size === "sm"
        ? "text-[length:var(--tone-text-sm)]"
        : size === "lg"
          ? "text-[length:var(--tone-text-base)]"
          : "text-[length:var(--tone-text-caption)]";

    const renderTriggerInner = (isBaseTrigger: boolean) => {
      const commonTriggerProps = {
        ref: mergeRefs(triggerBtnRef, forwardedRef),
        id: effectiveId,
        type: "button" as const,
        role: "combobox" as const,
        disabled: effectiveDisabled,
        "aria-expanded": open,
        "aria-haspopup": "listbox" as const,
        "aria-invalid": hasError ? true : ariaInvalidProp,
        "aria-describedby": describedBy,
        "aria-labelledby": resolvedLabelledBy,
        "aria-required": effectiveRequired || ariaRequiredProp || undefined,
      };

      const inputTriggerAriaLabel =
        label ?? (resolvedLabelledBy || fieldCtx?.hasLabel ? undefined : resolvedPlaceholder);
      const inputBtnClass = toneCn(
        "tone-input-focus flex min-w-[64px] flex-1 items-center justify-between gap-1.5 rounded-[var(--tone-radius-sm)] py-0.5 text-left outline-none",
        effectiveDisabled ? "cursor-not-allowed" : "cursor-pointer"
      );
      const inputBtnContent = (
        <>
          {selectedOptions.length === 0 ? (
            <span className="truncate px-0.5 text-[var(--tone-ink-faint)]">
              {resolvedPlaceholder}
            </span>
          ) : multiple ? (
            <span className="sr-only">{label ?? resolvedPlaceholder}</span>
          ) : (
            <span className="truncate px-0.5 text-[var(--tone-ink)]">
              {selectedOptions[0]?.label}
            </span>
          )}
          <ChevronDown
            size={14}
            strokeWidth={TONE_ICON_STROKE}
            absoluteStrokeWidth
            className={`ml-auto shrink-0 text-[var(--tone-ink-muted)] transition-transform duration-[var(--tone-dur-control)] ease-[var(--tone-ease-out)] ${
              open ? "rotate-180" : ""
            }`}
          />
        </>
      );

      return (
        <div
          data-invalid={hasError ? "true" : undefined}
          data-disabled={effectiveDisabled ? "true" : undefined}
          data-state={open ? "open" : undefined}
          style={{ minHeight: minHeightVar }}
          className={toneCn(
            "tone-field-surface flex w-full flex-wrap items-center justify-between gap-1.5 rounded-[var(--tone-radius-md)] px-3 py-1 text-left",
            textSizeClass
          )}
        >
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
            {multiple && (
              <AnimatePresence mode="popLayout" initial={false}>
                {visibleSelectedTags.map((opt) => (
                  <motion.span
                    key={opt.value}
                    layout={motionMode === "normal"}
                    initial={
                      motionMode === "normal"
                        ? { opacity: 0, scale: 0.84 }
                        : motionMode === "reduced"
                          ? { opacity: 0 }
                          : false
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    exit={
                      motionMode === "normal"
                        ? { opacity: 0, scale: 0.84, transition: TONE_EXIT_TRANSITION }
                        : motionMode === "reduced"
                          ? {
                              opacity: 0,
                              transition: resolveToneTransition(TONE_EXIT_TRANSITION, motionMode),
                            }
                          : { opacity: 0, transition: { duration: 0 } }
                    }
                    transition={resolveToneTransition(TONE_SPRING_SNAPPY, motionMode)}
                    className="inline-flex items-center gap-1 rounded-[var(--tone-radius-sm)] border border-[var(--tone-border)] bg-[var(--tone-bg-subtle)] px-2 py-0.5 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-ink)]"
                  >
                    <span>{opt.label}</span>
                    <button
                      type="button"
                      disabled={effectiveDisabled}
                      aria-label={isZh ? `移除 ${opt.label}` : `Remove ${opt.label}`}
                      onClick={() => toggleVal(opt.value)}
                      className="tone-focus tone-touch-target inline-flex cursor-pointer items-center justify-center rounded-[var(--tone-radius-sm)] text-[var(--tone-ink-muted)] transition-colors duration-[var(--tone-dur-instant)] ease-[var(--tone-ease-out)] hover:text-[var(--tone-ink)]"
                    >
                      <X size={11} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
                    </button>
                  </motion.span>
                ))}
              </AnimatePresence>
            )}
            {multiple && hiddenSelectedTags.length > 0 && (
              <span
                title={hiddenSelectedTags.map((o) => o.label).join(", ")}
                className="tone-tabular inline-flex items-center rounded-[var(--tone-radius-sm)] border border-[var(--tone-border)] bg-[var(--tone-bg-subtle)] px-2 py-0.5 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-ink-muted)]"
              >
                +{hiddenSelectedTags.length}
              </span>
            )}
            {isBaseTrigger ? (
              <BaseCombobox.Trigger
                {...commonTriggerProps}
                aria-label={inputTriggerAriaLabel}
                className={inputBtnClass}
              >
                {inputBtnContent}
              </BaseCombobox.Trigger>
            ) : (
              <button
                {...commonTriggerProps}
                aria-label={inputTriggerAriaLabel}
                onClick={() => {
                  if (!effectiveDisabled) setOpen((v) => !v);
                }}
                className={inputBtnClass}
              >
                {inputBtnContent}
              </button>
            )}
          </div>
        </div>
      );
    };

    const hiddenInputs = resolvedName && (
      <>
        {multiple ? (
          selectedValues.map((v) => (
            <input
              key={v}
              type="hidden"
              name={resolvedName}
              value={v}
              disabled={effectiveDisabled}
            />
          ))
        ) : (
          <input
            type="hidden"
            name={resolvedName}
            value={selectedValues[0] ?? ""}
            disabled={effectiveDisabled}
            required={effectiveRequired}
          />
        )}
      </>
    );

    const inlineErrorNode = (
      <ToneCollapse open={showInlineError} unmountOnExit>
        {renderedError && (
          <p
            id={errorId}
            role="alert"
            className="flex items-center gap-1.5 pt-1 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-danger-ink)]"
          >
            <AlertCircle size={12} strokeWidth={1.5} absoluteStrokeWidth className="shrink-0" />
            <span>{renderedError}</span>
          </p>
        )}
      </ToneCollapse>
    );

    if (useSheet) {
      return (
        <div
          ref={triggerAnchorRef}
          className={toneCn("relative inline-flex min-w-0 flex-col align-top", className)}
        >
          {hiddenInputs}
          {renderTriggerInner(false)}
          <ToneSheet
            open={open}
            onClose={closeMenu}
            side="bottom"
            title={sheetTitle}
            locale={locale}
          >
            <div className="space-y-2">
              <div className="tone-field-surface flex items-center gap-2 rounded-[var(--tone-radius-md)] px-3 py-2">
                <Search
                  size={14}
                  strokeWidth={TONE_ICON_STROKE}
                  absoluteStrokeWidth
                  className="shrink-0 text-[var(--tone-ink-faint)]"
                />
                <input
                  type="text"
                  role="combobox"
                  aria-expanded={open}
                  aria-autocomplete="list"
                  aria-label={resolvedSearchPlaceholder}
                  aria-activedescendant={
                    flatSheetOptions[sheetActiveIdx] && !flatSheetOptions[sheetActiveIdx]?.disabled
                      ? `${listboxId}-sheet-opt-${sheetActiveIdx}`
                      : undefined
                  }
                  value={query}
                  onChange={(e) => handleQueryInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (isImeComposing(e)) return;
                    const enabledIndices = flatSheetOptions
                      .map((o, idx) => (o.disabled ? -1 : idx))
                      .filter((idx) => idx >= 0);
                    if (e.key === "ArrowDown" && enabledIndices.length > 0) {
                      e.preventDefault();
                      const pos = enabledIndices.indexOf(sheetActiveIdx);
                      const nextIdx = enabledIndices[(pos + 1) % enabledIndices.length]!;
                      setSheetActiveIdx(nextIdx);
                      sheetOptRefs.current[nextIdx]?.scrollIntoView?.({ block: "nearest" });
                      return;
                    }
                    if (e.key === "ArrowUp" && enabledIndices.length > 0) {
                      e.preventDefault();
                      const pos = enabledIndices.indexOf(sheetActiveIdx);
                      const nextIdx =
                        enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length]!;
                      setSheetActiveIdx(nextIdx);
                      sheetOptRefs.current[nextIdx]?.scrollIntoView?.({ block: "nearest" });
                      return;
                    }
                    if (e.key === "Home" && enabledIndices.length > 0) {
                      e.preventDefault();
                      const nextIdx = enabledIndices[0]!;
                      setSheetActiveIdx(nextIdx);
                      sheetOptRefs.current[nextIdx]?.scrollIntoView?.({ block: "nearest" });
                      return;
                    }
                    if (e.key === "End" && enabledIndices.length > 0) {
                      e.preventDefault();
                      const nextIdx = enabledIndices[enabledIndices.length - 1]!;
                      setSheetActiveIdx(nextIdx);
                      sheetOptRefs.current[nextIdx]?.scrollIntoView?.({ block: "nearest" });
                      return;
                    }
                    if (e.key === "Enter") {
                      if (canCreate && enabledIndices.length === 0) {
                        e.preventDefault();
                        handleCreate();
                        return;
                      }
                      const activeOpt = flatSheetOptions[sheetActiveIdx];
                      if (activeOpt && !activeOpt.disabled) {
                        e.preventDefault();
                        toggleVal(activeOpt.value);
                        return;
                      }
                      if (canCreate) {
                        e.preventDefault();
                        handleCreate();
                      }
                    }
                  }}
                  placeholder={resolvedSearchPlaceholder}
                  aria-controls={listboxId}
                  className="w-full min-w-0 bg-transparent text-[16px] text-[var(--tone-ink)] outline-none placeholder:text-[var(--tone-ink-faint)] sm:text-[length:var(--tone-text-caption)]"
                />
                {loading && (
                  <ToneSpinner
                    size="xs"
                    role="presentation"
                    aria-hidden="true"
                    className="shrink-0 text-[var(--tone-ink-faint)]"
                  />
                )}
              </div>
              <div
                id={listboxId}
                role="listbox"
                aria-multiselectable={multiple || undefined}
                className="tone-scrollbar max-h-[45vh] space-y-1 overflow-y-auto py-0.5"
              >
                {loading && filtered.length === 0 ? (
                  <div className="py-6 text-center text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
                    {isZh ? "搜索中..." : "Searching..."}
                  </div>
                ) : filtered.length === 0 && !canCreate ? (
                  <div className="py-6 text-center text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
                    {resolvedEmptyLabel}
                  </div>
                ) : (
                  (() => {
                    let runningIdx = 0;
                    return groupedFiltered.map(([groupName, entries]) => (
                      <div key={groupName || "__default"} className="space-y-0.5">
                        {groupName && (
                          <div className="px-2.5 pt-1.5 pb-0.5 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-ink-muted)]">
                            {groupName}
                          </div>
                        )}
                        {entries.map((opt) => {
                          const flatIdx = runningIdx;
                          runningIdx += 1;
                          const active = selectedValues.includes(opt.value);
                          const highlighted = flatIdx === sheetActiveIdx && !opt.disabled;
                          return (
                            <button
                              key={opt.value}
                              id={`${listboxId}-sheet-opt-${flatIdx}`}
                              ref={(el) => {
                                sheetOptRefs.current[flatIdx] = el;
                              }}
                              type="button"
                              role="option"
                              tabIndex={-1}
                              disabled={opt.disabled}
                              aria-selected={active}
                              onMouseEnter={() => {
                                if (!opt.disabled) setSheetActiveIdx(flatIdx);
                              }}
                              onClick={() => toggleVal(opt.value)}
                              className={toneCn(
                                "tone-focus flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-[var(--tone-radius-md)] px-3 py-2 text-left text-[length:var(--tone-text-base)] text-[var(--tone-ink)] transition-colors duration-[var(--tone-dur-instant)] ease-[var(--tone-ease-out)]",
                                active
                                  ? "bg-[var(--tone-bg-selected)] font-semibold"
                                  : highlighted
                                    ? "bg-[var(--tone-bg-hover)]"
                                    : "active:bg-[var(--tone-bg-hover)]",
                                opt.disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer"
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                {multiple && <ToneCheckboxIndicator checked={active} />}
                                {opt.icon}
                                <span className="min-w-0">
                                  <span className="block truncate">{opt.label}</span>
                                  {opt.description && (
                                    <span className="block truncate text-[length:var(--tone-text-sm)] font-normal text-[var(--tone-ink-muted)]">
                                      {opt.description}
                                    </span>
                                  )}
                                </span>
                              </span>
                              <span className="flex shrink-0 items-center gap-2">
                                {opt.count !== undefined && (
                                  <span className="tone-tabular text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
                                    {opt.count}
                                  </span>
                                )}
                                {!multiple && active && (
                                  <Check
                                    size={16}
                                    strokeWidth={TONE_ICON_STROKE}
                                    absoluteStrokeWidth
                                    className="shrink-0 text-[var(--tone-ink)]"
                                  />
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ));
                  })()
                )}
              </div>
              {canCreate && (
                <div className="border-t border-[var(--tone-border)] pt-1.5">
                  <button
                    type="button"
                    onClick={handleCreate}
                    className="tone-focus flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--tone-radius-md)] px-3 py-2 text-[length:var(--tone-text-base)] font-medium text-[var(--tone-accent-ink)] hover:bg-[var(--tone-bg-hover)]"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <Plus size={14} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
                      <span className="truncate">
                        {isZh ? `创建 "${trimmedQuery}"` : `Create "${trimmedQuery}"`}
                      </span>
                    </span>
                  </button>
                </div>
              )}
              {multiple && selectedValues.length > 0 && (
                <div className="border-t border-[var(--tone-border)] pt-1.5">
                  <button
                    type="button"
                    onClick={() => commitValue([])}
                    className="tone-focus min-h-[44px] w-full cursor-pointer rounded-[var(--tone-radius-md)] py-2 text-center text-[length:var(--tone-text-base)] font-medium text-[var(--tone-ink-secondary)] hover:text-[var(--tone-ink)] active:bg-[var(--tone-bg-hover)]"
                  >
                    {isZh ? "清除" : "Clear"}
                  </button>
                </div>
              )}
            </div>
          </ToneSheet>
          {inlineErrorNode}
        </div>
      );
    }

    const baseValue = multiple ? selectedValues : (selectedValues[0] ?? null);

    return (
      <div
        ref={triggerAnchorRef}
        className={toneCn("relative inline-flex min-w-0 flex-col align-top", className)}
      >
        <span ref={portal.probeRef} style={{ display: "none" }} aria-hidden="true" />
        {hiddenInputs}
        <BaseCombobox.Root
          items={filtered.map((o) => o.value)}
          multiple={multiple as never}
          value={baseValue as never}
          onValueChange={handleBaseValueChange as never}
          open={open}
          onOpenChange={handleBaseOpenChange}
          inputValue={query}
          onInputValueChange={(nextQuery) => handleQueryInput(nextQuery)}
          onItemHighlighted={(_val, details) => {
            if (typeof details.index === "number" && details.index >= 0) {
              setHighlightedIdx(details.index);
            }
          }}
          filter={null}
          autoHighlight={"always" as unknown as boolean}
          disabled={effectiveDisabled}
          itemToStringLabel={(val) => optionByValue.get(String(val))?.label ?? String(val)}
        >
          {renderTriggerInner(true)}
          <BaseCombobox.Portal container={portal.container}>
            <div
              data-tone-portal-layer="true"
              {...portal.attrs}
              className={portal.className || undefined}
              style={{
                display: "contents",
                ...(portal.inlineVars as React.CSSProperties),
              }}
            >
              <BaseCombobox.Positioner
                anchor={triggerAnchorRef}
                side="bottom"
                align="start"
                sideOffset={6}
                collisionPadding={8}
                style={{ zIndex }}
                className="outline-none"
              >
                <BaseCombobox.Popup
                  finalFocus={triggerBtnRef}
                  data-tone-glass-host=""
                  data-tone-glass-surface="true"
                  style={{
                    fontFamily: "var(--tone-font-sans)",
                    minWidth: resolvedMatchWidth
                      ? "max(var(--anchor-width, 228px), 228px)"
                      : "228px",
                  }}
                  className="tone-glass-floating tone-popup-motion relative max-w-[calc(100vw-16px)] overflow-visible rounded-[var(--tone-radius-lg)] border outline-none"
                >
                  <div className="relative z-10 overflow-hidden rounded-[inherit]">
                    <ToneGlassSurfaceProvider tier="floating">
                      <div className="flex items-center gap-2 border-b border-[var(--tone-border)] px-2.5 py-2">
                        <Search
                          size={13}
                          strokeWidth={TONE_ICON_STROKE}
                          absoluteStrokeWidth
                          className="shrink-0 text-[var(--tone-ink-faint)]"
                        />
                        <BaseCombobox.Input
                          ref={searchInputRef}
                          aria-label={resolvedSearchPlaceholder}
                          placeholder={resolvedSearchPlaceholder}
                          onKeyDown={(e) => {
                            if (isImeComposing(e)) return;
                            if (e.key === "ArrowDown") {
                              lastNavDirRef.current = 1;
                            } else if (e.key === "ArrowUp") {
                              lastNavDirRef.current = -1;
                            }
                            if (e.key === "Enter" && filtered.length === 0 && canCreate) {
                              e.preventDefault();
                              handleCreate();
                            }
                          }}
                          className="w-full min-w-0 bg-transparent text-[16px] text-[var(--tone-ink)] outline-none placeholder:text-[var(--tone-ink-faint)] sm:text-[length:var(--tone-text-caption)]"
                        />
                        {loading && (
                          <ToneSpinner
                            size="xs"
                            role="presentation"
                            aria-hidden="true"
                            className="shrink-0 text-[var(--tone-ink-faint)]"
                          />
                        )}
                      </div>
                      <BaseCombobox.List
                        id={listboxId}
                        aria-multiselectable={multiple || undefined}
                        className={
                          shouldVirtualize ? "" : "tone-scrollbar max-h-56 overflow-y-auto p-1"
                        }
                      >
                        {loading && filtered.length === 0 ? (
                          <div className="py-5 text-center text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
                            {isZh ? "搜索中..." : "Searching..."}
                          </div>
                        ) : filtered.length === 0 && !canCreate ? (
                          <BaseCombobox.Empty className="py-5 text-center text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
                            {resolvedEmptyLabel}
                          </BaseCombobox.Empty>
                        ) : shouldVirtualize ? (
                          <VirtualizedComboboxItems
                            items={filtered}
                            selectedValues={selectedValues}
                            multiple={multiple}
                          />
                        ) : (
                          groupedFiltered.map(([groupName, entries]) =>
                            groupName ? (
                              <BaseCombobox.Group key={groupName} className="mb-1 last:mb-0">
                                <BaseCombobox.GroupLabel className="px-2 py-1 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-ink-muted)]">
                                  {groupName}
                                </BaseCombobox.GroupLabel>
                                {entries.map((opt) => {
                                  const active = selectedValues.includes(opt.value);
                                  return (
                                    <BaseCombobox.Item
                                      key={opt.value}
                                      value={opt.value}
                                      disabled={opt.disabled}
                                      className={toneCn(
                                        "tone-focus flex w-full items-center justify-between gap-2 rounded-[var(--tone-radius-sm)] px-2 py-1.5 text-left text-[length:var(--tone-text-caption)] text-[var(--tone-ink)] transition-colors duration-[var(--tone-dur-instant)] ease-[var(--tone-ease-out)] data-[highlighted]:bg-[var(--tone-bg-hover)]",
                                        active && !multiple && "font-medium",
                                        opt.disabled
                                          ? "cursor-not-allowed opacity-45"
                                          : "cursor-pointer"
                                      )}
                                    >
                                      <span className="flex min-w-0 items-center gap-2">
                                        {multiple && <ToneCheckboxIndicator checked={active} />}
                                        {opt.icon}
                                        <span className="min-w-0">
                                          <span className="block truncate">{opt.label}</span>
                                          {opt.description && (
                                            <span className="block truncate text-[length:var(--tone-text-sm)] font-normal text-[var(--tone-ink-muted)]">
                                              {opt.description}
                                            </span>
                                          )}
                                        </span>
                                      </span>
                                      <span className="flex shrink-0 items-center gap-1.5">
                                        {opt.count !== undefined && (
                                          <span className="tone-tabular text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
                                            {opt.count}
                                          </span>
                                        )}
                                        {!multiple && active && (
                                          <Check
                                            size={14}
                                            strokeWidth={TONE_ICON_STROKE}
                                            absoluteStrokeWidth
                                            className="shrink-0 text-[var(--tone-ink)]"
                                          />
                                        )}
                                      </span>
                                    </BaseCombobox.Item>
                                  );
                                })}
                              </BaseCombobox.Group>
                            ) : (
                              <div key="__default" className="mb-1 last:mb-0">
                                {entries.map((opt) => {
                                  const active = selectedValues.includes(opt.value);
                                  return (
                                    <BaseCombobox.Item
                                      key={opt.value}
                                      value={opt.value}
                                      disabled={opt.disabled}
                                      className={toneCn(
                                        "tone-focus flex w-full items-center justify-between gap-2 rounded-[var(--tone-radius-sm)] px-2 py-1.5 text-left text-[length:var(--tone-text-caption)] text-[var(--tone-ink)] transition-colors duration-[var(--tone-dur-instant)] ease-[var(--tone-ease-out)] data-[highlighted]:bg-[var(--tone-bg-hover)]",
                                        active && !multiple && "font-medium",
                                        opt.disabled
                                          ? "cursor-not-allowed opacity-45"
                                          : "cursor-pointer"
                                      )}
                                    >
                                      <span className="flex min-w-0 items-center gap-2">
                                        {multiple && <ToneCheckboxIndicator checked={active} />}
                                        {opt.icon}
                                        <span className="min-w-0">
                                          <span className="block truncate">{opt.label}</span>
                                          {opt.description && (
                                            <span className="block truncate text-[length:var(--tone-text-sm)] font-normal text-[var(--tone-ink-muted)]">
                                              {opt.description}
                                            </span>
                                          )}
                                        </span>
                                      </span>
                                      <span className="flex shrink-0 items-center gap-1.5">
                                        {opt.count !== undefined && (
                                          <span className="tone-tabular text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
                                            {opt.count}
                                          </span>
                                        )}
                                        {!multiple && active && (
                                          <Check
                                            size={14}
                                            strokeWidth={TONE_ICON_STROKE}
                                            absoluteStrokeWidth
                                            className="shrink-0 text-[var(--tone-ink)]"
                                          />
                                        )}
                                      </span>
                                    </BaseCombobox.Item>
                                  );
                                })}
                              </div>
                            )
                          )
                        )}
                      </BaseCombobox.List>
                      {canCreate && (
                        <div className="border-t border-[var(--tone-border)] p-1">
                          <button
                            type="button"
                            onClick={handleCreate}
                            className="tone-focus flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--tone-radius-sm)] px-2 py-1.5 text-left text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-accent-ink)] hover:bg-[var(--tone-bg-hover)]"
                          >
                            <span className="inline-flex min-w-0 items-center gap-1.5">
                              <Plus size={13} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
                              <span className="truncate">
                                {isZh ? `创建 "${trimmedQuery}"` : `Create "${trimmedQuery}"`}
                              </span>
                            </span>
                            <ToneKbd>↵</ToneKbd>
                          </button>
                        </div>
                      )}
                      {multiple && selectedValues.length > 0 && (
                        <div className="border-t border-[var(--tone-border)] p-1">
                          <button
                            type="button"
                            onClick={() => commitValue([])}
                            className="tone-focus w-full cursor-pointer rounded-[var(--tone-radius-sm)] py-1 text-center text-[length:var(--tone-text-sm)] text-[var(--tone-ink-secondary)] hover:bg-[var(--tone-bg-hover)] hover:text-[var(--tone-ink)]"
                          >
                            {isZh ? "清除" : "Clear"}
                          </button>
                        </div>
                      )}
                    </ToneGlassSurfaceProvider>
                  </div>
                </BaseCombobox.Popup>
              </BaseCombobox.Positioner>
            </div>
          </BaseCombobox.Portal>
        </BaseCombobox.Root>
        {inlineErrorNode}
      </div>
    );
  }
);

export const Combobox = ToneCombobox;
export type ComboboxOption = ToneComboboxOption;
export type ComboboxProps = ToneComboboxProps;
