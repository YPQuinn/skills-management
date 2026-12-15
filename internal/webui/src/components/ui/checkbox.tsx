"use client";
/* @tone-ui-primitive */

import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { motion } from "motion/react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { type ToneLocale, triggerToneSound } from "@/lib/tone-format";
import { resolveToneTransition, TONE_DURATIONS, TONE_EASE_OUT } from "@/lib/tone-motion";
import { triggerToneHaptic, useToneLocale, useToneMotionMode } from "@/lib/tone-runtime";
import { useToneFieldContext, useToneFormError } from "@/components/ui/field";

export interface ToneCheckboxProps {
  checked?: boolean | "indeterminate";
  defaultChecked?: boolean | "indeterminate";
  onCheckedChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  /** Physical checkbox size (`"sm"` 14px, `"md"` 16px default, `"lg"` 20px). */
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  haptic?: boolean;
  sound?: boolean;
  ariaLabel?: string;
  "aria-label"?: string;
  id?: string;
  name?: string;
  value?: string;
  required?: boolean;
  locale?: ToneLocale;
  "aria-invalid"?: React.AriaAttributes["aria-invalid"];
  "aria-describedby"?: string;
  "aria-labelledby"?: string;
  className?: string;
  labelClassName?: string;
}

export interface ToneCheckboxIndicatorProps {
  checked?: boolean | "indeterminate";
  size?: "sm" | "md" | "lg";
  invalid?: boolean;
  className?: string;
}

/**
 * Non-interactive visual checkbox indicator sharing 100% identical geometry and WCAG 3:1
 * border tokens with `ToneCheckbox`, safe to nest inside `role="option"` or `role="treeitem"` rows.
 */
export function ToneCheckboxIndicator({
  checked = false,
  size = "md",
  invalid = false,
  className = "",
}: ToneCheckboxIndicatorProps) {
  const isChecked = checked === true;
  const isIndeterminate = checked === "indeterminate";
  const isActive = isChecked || isIndeterminate;
  const boxSize = size === "sm" ? 14 : size === "lg" ? 20 : 16;

  return (
    <span
      aria-hidden="true"
      data-checked={isChecked ? "true" : undefined}
      data-indeterminate={isIndeterminate ? "true" : undefined}
      style={{
        width: boxSize,
        height: boxSize,
      }}
      className={toneCn(
        "inline-flex shrink-0 items-center justify-center rounded-[var(--tone-radius-sm)] border transition-colors duration-[var(--tone-dur-instant)] ease-[var(--tone-ease-out)]",
        isActive
          ? invalid
            ? "border-[var(--tone-danger-solid)] bg-[var(--tone-danger-solid)] text-[var(--tone-ink-on-danger)] shadow-[var(--tone-bevel-solid)]"
            : "border-[var(--tone-accent-solid)] bg-[var(--tone-accent-solid)] text-[var(--tone-ink-on-accent)] shadow-[var(--tone-bevel-solid)]"
          : invalid
            ? "border-[var(--tone-danger-solid)] bg-[var(--tone-bg-surface)] shadow-[var(--tone-input-trough)]"
            : "border-[var(--tone-border-control)] bg-[var(--tone-bg-surface)] shadow-[var(--tone-input-trough)]",
        className
      )}
    >
      {isActive && (
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          {isChecked ? (
            <path
              d="M2.4 6.2L4.9 8.7L9.6 3.5"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <path d="M2.5 6H9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          )}
        </svg>
      )}
    </span>
  );
}

export const ToneCheckbox = React.forwardRef<HTMLButtonElement, ToneCheckboxProps>(
  function ToneCheckbox(
    {
      checked: controlledChecked,
      defaultChecked = false,
      onCheckedChange,
      label,
      description,
      size = "md",
      disabled: disabledProp,
      haptic = true,
      sound = true,
      ariaLabel,
      "aria-label": ariaLabelKebab,
      id: idProp,
      name,
      value,
      required: requiredProp,
      locale: localeProp,
      "aria-invalid": ariaInvalidProp,
      "aria-describedby": ariaDescribedbyProp,
      "aria-labelledby": ariaLabelledbyProp,
      className = "",
      labelClassName = "",
    },
    forwardedRef
  ) {
    const isZh = useToneLocale(localeProp) === "zh";
    const fieldCtx = useToneFieldContext();
    const motionMode = useToneMotionMode();
    const pathTx = resolveToneTransition(
      {
        pathLength: { duration: TONE_DURATIONS.control, ease: TONE_EASE_OUT },
        opacity: { duration: TONE_DURATIONS.instant, ease: TONE_EASE_OUT },
      },
      motionMode
    );
    const explicitAriaLabel = ariaLabelKebab ?? ariaLabel;
    const resolvedLabelledBy =
      ariaLabelledbyProp ?? (!label && !explicitAriaLabel ? fieldCtx?.labelId : undefined);
    const resolvedAriaLabel =
      explicitAriaLabel ??
      label ??
      (resolvedLabelledBy || fieldCtx?.hasLabel ? undefined : isZh ? "复选框" : "Checkbox");
    const resolvedName = name ?? fieldCtx?.name;
    const formError = useToneFormError(resolvedName);
    const autoId = React.useId();
    const id = idProp ?? fieldCtx?.controlId ?? autoId;
    const effectiveDisabled = Boolean(disabledProp ?? fieldCtx?.disabled);
    const effectiveRequired = Boolean(requiredProp ?? fieldCtx?.required);
    const isAriaInvalid = ariaInvalidProp === true || ariaInvalidProp === "true";
    const hasError = isAriaInvalid || Boolean(fieldCtx?.invalid) || Boolean(!fieldCtx && formError);
    const describedBy =
      [ariaDescribedbyProp, fieldCtx?.descriptionId, fieldCtx?.errorId].filter(Boolean).join(" ") ||
      undefined;

    const [uncontrolledChecked, setUncontrolledChecked] = React.useState<boolean | "indeterminate">(
      defaultChecked
    );
    const isControlled = controlledChecked !== undefined;
    const checked = isControlled ? controlledChecked : uncontrolledChecked;
    const isChecked = checked === true;
    const isIndeterminate = checked === "indeterminate";
    const isActive = isChecked || isIndeterminate;

    const boxSize = size === "sm" ? 14 : size === "lg" ? 20 : 16;
    const activeBg = hasError ? "var(--tone-danger-solid)" : "var(--tone-accent-solid)";
    const activeInk = hasError ? "var(--tone-ink-on-danger)" : "var(--tone-ink-on-accent)";

    const box = (
      <BaseCheckbox.Root
        ref={forwardedRef}
        id={id}
        name={resolvedName}
        value={value}
        required={effectiveRequired}
        checked={isChecked}
        indeterminate={isIndeterminate}
        disabled={effectiveDisabled}
        aria-label={resolvedAriaLabel}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy}
        aria-labelledby={resolvedLabelledBy}
        onCheckedChange={(next) => {
          if (effectiveDisabled) return;
          if (haptic) triggerToneHaptic("selection");
          if (sound) triggerToneSound(next ? "toggle-on" : "toggle-off");
          if (!isControlled) setUncontrolledChecked(next);
          onCheckedChange?.(next);
        }}
        style={{
          width: boxSize,
          height: boxSize,
          ...(isActive
            ? {
                backgroundColor: activeBg,
                borderColor: activeBg,
                color: activeInk,
              }
            : undefined),
        }}
        className={toneCn(
          "tone-focus tone-pressable tone-press-icon relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[var(--tone-radius-sm)] border",
          isActive
            ? "shadow-[var(--tone-bevel-solid)]"
            : hasError
              ? "border-[var(--tone-danger-solid)] bg-[var(--tone-bg-surface)] shadow-[var(--tone-input-trough)]"
              : "border-[var(--tone-border-control)] bg-[var(--tone-bg-surface)] shadow-[var(--tone-input-trough)] hover:border-[var(--tone-border-hover)]",
          effectiveDisabled && (label ? "cursor-not-allowed" : "cursor-not-allowed opacity-55"),
          !label && className
        )}
      >
        <BaseCheckbox.Indicator keepMounted className="flex items-center justify-center">
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <motion.path
              d="M2.4 6.2L4.9 8.7L9.6 3.5"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={{ pathLength: isChecked ? 1 : 0, opacity: isChecked ? 1 : 0 }}
              transition={pathTx}
            />
            <motion.path
              d="M2.5 6H9.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              initial={false}
              animate={{ pathLength: isIndeterminate ? 1 : 0, opacity: isIndeterminate ? 1 : 0 }}
              transition={pathTx}
            />
          </svg>
        </BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
    );

    if (!label) return box;

    return (
      <label
        htmlFor={id}
        data-multiline={description ? "true" : undefined}
        style={{ "--tone-control-size": `${boxSize}px` } as React.CSSProperties}
        className={toneCn(
          "tone-control-row select-none",
          effectiveDisabled ? "cursor-not-allowed opacity-55" : "cursor-pointer",
          className
        )}
      >
        <span className="tone-control-row-leading flex shrink-0">{box}</span>
        <span className="tone-control-row-body flex flex-col gap-0.5">
          <span
            className={toneCn(
              "text-[length:var(--tone-text-caption)] leading-snug text-[var(--tone-ink)]",
              description ? "font-medium" : "font-normal",
              labelClassName
            )}
          >
            {label}
          </span>
          {description && (
            <span className="text-[length:var(--tone-text-caption)] leading-snug text-[var(--tone-ink-muted)]">
              {description}
            </span>
          )}
        </span>
      </label>
    );
  }
);

export const Checkbox = ToneCheckbox;
