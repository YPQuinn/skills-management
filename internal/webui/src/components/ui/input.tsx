"use client";
/* @tone-ui-primitive */

import { AlertCircle, Eye, EyeOff, X } from "lucide-react";
import { AnimatePresence, motion, useAnimate } from "motion/react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { resolveToneTransition, TONE_ERROR_SHAKE, TONE_EXIT_TRANSITION } from "@/lib/tone-motion";
import { mergeRefs, useIsomorphicLayoutEffect, useToneLocale, useToneMotionMode } from "@/lib/tone-runtime";
import { useToneFieldContext, useToneFormError } from "@/components/ui/field";
import { ToneCollapse } from "@/components/ui/presence";

export type ToneInputSize = "sm" | "md" | "lg";
export type ToneInputSurface = "default" | "ghost";

export interface ToneInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  size?: ToneInputSize;
  surface?: ToneInputSurface;
  htmlSize?: number;
  leadingIcon?: React.ReactNode;
  startAdornment?: React.ReactNode;
  trailing?: React.ReactNode;
  endAdornment?: React.ReactNode;
  clearable?: boolean;
  onClear?: () => void;
  togglePassword?: boolean;
  error?: string | boolean | null;
  locale?: "zh" | "en";
  wrapperClassName?: string;
}

export const ToneInput = React.forwardRef<HTMLInputElement, ToneInputProps>(function ToneInput(
  {
    size = "md",
    surface = "default",
    htmlSize,
    leadingIcon,
    startAdornment,
    trailing,
    endAdornment,
    clearable = false,
    onClear,
    togglePassword = false,
    error,
    locale: localeProp,
    wrapperClassName = "",
    className = "",
    style,
    type = "text",
    value,
    defaultValue,
    onChange,
    "aria-invalid": ariaInvalidProp,
    "aria-describedby": ariaDescribedbyProp,
    ...rest
  },
  ref
) {
  const locale = useToneLocale(localeProp);
  const isZh = locale === "zh";
  const motionMode = useToneMotionMode();
  const reduced = motionMode !== "normal";
  const microTx = resolveToneTransition(TONE_EXIT_TRANSITION, motionMode);
  const fieldCtx = useToneFieldContext();
  const resolvedName = rest.name ?? fieldCtx?.name;
  const formError = useToneFormError(resolvedName);
  const [showPwd, setShowPwd] = React.useState(false);
  const [uncontrolledText, setUncontrolledText] = React.useState(
    defaultValue !== undefined ? String(defaultValue) : ""
  );
  const innerRef = React.useRef<HTMLInputElement | null>(null);
  const trailingRef = React.useRef<HTMLSpanElement | null>(null);
  const [measuredTrailingPx, setMeasuredTrailingPx] = React.useState<number | null>(null);
  const errorId = React.useId();

  const resolvedLeading = leadingIcon ?? startAdornment;
  const resolvedTrailing = trailing ?? endAdornment;
  const isControlled = value !== undefined;
  const currentValueStr = isControlled ? String(value) : uncontrolledText;
  const isAriaInvalid = ariaInvalidProp === true || ariaInvalidProp === "true";
  const effectiveDisabled = Boolean(rest.disabled ?? fieldCtx?.disabled);
  const effectiveRequired = Boolean(rest.required ?? fieldCtx?.required);
  const effectiveId = rest.id ?? fieldCtx?.controlId;
  const inheritedError = fieldCtx ? null : formError;
  const hasError =
    Boolean(error) || isAriaInvalid || Boolean(fieldCtx?.invalid) || Boolean(inheritedError);
  const errorMessage =
    typeof error === "string" && error.length > 0 ? error : error === false ? null : inheritedError;
  const showInlineError = Boolean(errorMessage && !fieldCtx?.errorMessage);
  const lastErrorRef = React.useRef<string | null>(errorMessage);
  if (errorMessage) lastErrorRef.current = errorMessage;
  const effectiveType = togglePassword ? (showPwd ? "text" : "password") : type;
  const canClear =
    clearable &&
    !effectiveDisabled &&
    currentValueStr.length > 0 &&
    (Boolean(onClear) || !isControlled);

  const describedBy =
    [
      ariaDescribedbyProp,
      fieldCtx?.descriptionId,
      fieldCtx?.errorId,
      errorMessage ? errorId : undefined,
    ]
      .filter(Boolean)
      .join(" ") || undefined;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isControlled) setUncontrolledText(e.target.value);
    onChange?.(e);
  };

  const handleClear = () => {
    if (!isControlled && innerRef.current) {
      innerRef.current.value = "";
      setUncontrolledText("");
    }
    onClear?.();
    innerRef.current?.focus();
  };

  const trailingSlotCount =
    (canClear ? 1 : 0) + (togglePassword ? 1 : 0) + (resolvedTrailing ? 1 : 0);

  useIsomorphicLayoutEffect(() => {
    const el = trailingRef.current;
    if (!el || trailingSlotCount === 0) {
      setMeasuredTrailingPx(null);
      return;
    }
    const update = () => {
      const width = Math.ceil(el.getBoundingClientRect().width);
      setMeasuredTrailingPx(width > 0 ? width + 16 : null);
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [trailingSlotCount, canClear, togglePassword, Boolean(resolvedTrailing)]);

  const fallbackPaddingRightClass =
    trailingSlotCount === 0
      ? resolvedLeading
        ? "pr-3"
        : ""
      : resolvedTrailing && (canClear || togglePassword)
        ? "pr-24"
        : trailingSlotCount >= 2
          ? "pr-16"
          : resolvedTrailing
            ? "pr-14"
            : "pr-9";

  const prevErrorRef = React.useRef(hasError);
  const [shakeScope, animateShake] = useAnimate();
  React.useEffect(() => {
    const triggered = hasError && !prevErrorRef.current;
    prevErrorRef.current = hasError;
    if (!triggered || reduced || !shakeScope.current) return;
    const controls = animateShake(
      shakeScope.current,
      { x: TONE_ERROR_SHAKE.x },
      TONE_ERROR_SHAKE.transition
    );
    return () => {
      controls.stop();
    };
  }, [hasError, reduced, shakeScope, animateShake]);

  return (
    <div data-tone-input-root="" className={toneCn("w-full min-w-0", wrapperClassName)}>
      <div ref={shakeScope} className="relative flex h-full items-center">
        {resolvedLeading && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 z-20 inline-flex items-center text-[var(--tone-ink-faint)]"
          >
            {resolvedLeading}
          </span>
        )}
        <input
          {...rest}
          ref={mergeRefs(innerRef, ref)}
          size={htmlSize}
          id={effectiveId}
          name={resolvedName}
          disabled={effectiveDisabled}
          required={effectiveRequired}
          type={effectiveType}
          value={value}
          defaultValue={defaultValue}
          onChange={handleChange}
          data-invalid={hasError ? "true" : undefined}
          data-disabled={effectiveDisabled ? "true" : undefined}
          aria-invalid={hasError ? true : ariaInvalidProp}
          aria-describedby={describedBy}
          style={{
            fontFamily: "var(--tone-font-sans)",
            ...(measuredTrailingPx !== null && trailingSlotCount > 0
              ? { paddingRight: `${measuredTrailingPx}px` }
              : {}),
            ...style,
          }}
          className={toneCn(
            "tone-input-focus relative z-10 w-full min-w-0 rounded-[var(--tone-radius-md)] text-[16px] text-[var(--tone-ink)] outline-none",
            "placeholder:text-[var(--tone-ink-faint)] disabled:cursor-not-allowed",
            size === "sm"
              ? "h-[var(--tone-control-h-sm)] sm:text-[length:var(--tone-text-sm)]"
              : size === "lg"
                ? "h-[var(--tone-control-h-lg)] sm:text-[length:var(--tone-text-base)]"
                : "h-[var(--tone-control-h-md)] sm:text-[length:var(--tone-text-caption)]",
            surface === "ghost"
              ? hasError
                ? "border border-[var(--tone-danger)] bg-transparent shadow-none transition-[border-color,box-shadow,background-color] duration-[var(--tone-dur-micro)] ease-[var(--tone-ease-out)] focus:shadow-[var(--tone-shadow-danger-focus)] disabled:opacity-50"
                : "border border-transparent bg-transparent shadow-none transition-[border-color,box-shadow,background-color] duration-[var(--tone-dur-micro)] ease-[var(--tone-ease-out)] hover:bg-[var(--tone-bg-hover)] focus:border-[var(--tone-control-accent)] focus:bg-[var(--tone-bg-surface)] focus:shadow-[var(--tone-shadow-input-focus)] disabled:opacity-50"
              : "tone-field-surface",
            resolvedLeading ? "pl-9" : "px-3.5",
            trailingSlotCount > 0 ? fallbackPaddingRightClass : "",
            className
          )}
        />
        {(trailingSlotCount > 0 || clearable) && (
          <span
            ref={trailingRef}
            className="absolute right-2.5 z-10 inline-flex shrink-0 items-center gap-1.5"
          >
            <AnimatePresence initial={false}>
              {canClear && (
                <motion.button
                  key="tone-input-clear"
                  type="button"
                  onClick={handleClear}
                  aria-label={isZh ? "清除" : "Clear"}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
                  transition={microTx}
                  className="tone-focus tone-touch-target inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[var(--tone-radius-sm)] text-[var(--tone-ink-faint)] transition-colors duration-[var(--tone-dur-micro)] ease-[var(--tone-ease-out)] hover:bg-[var(--tone-bg-hover)] hover:text-[var(--tone-ink)]"
                >
                  <X size={13} strokeWidth={1.5} absoluteStrokeWidth />
                </motion.button>
              )}
            </AnimatePresence>
            {togglePassword && (
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={
                  showPwd
                    ? isZh
                      ? "隐藏密码"
                      : "Hide password"
                    : isZh
                      ? "显示密码"
                      : "Show password"
                }
                className="tone-focus tone-touch-target inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-[var(--tone-radius-sm)] text-[var(--tone-ink-faint)] transition-colors duration-[var(--tone-dur-micro)] ease-[var(--tone-ease-out)] hover:bg-[var(--tone-bg-hover)] hover:text-[var(--tone-ink)]"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={showPwd ? "hide" : "show"}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
                    transition={microTx}
                    className="inline-flex items-center justify-center"
                  >
                    {showPwd ? (
                      <EyeOff size={13} strokeWidth={1.5} absoluteStrokeWidth />
                    ) : (
                      <Eye size={13} strokeWidth={1.5} absoluteStrokeWidth />
                    )}
                  </motion.span>
                </AnimatePresence>
              </button>
            )}
            {resolvedTrailing}
          </span>
        )}
      </div>
      <ToneCollapse open={showInlineError} unmountOnExit>
        <p
          id={errorId}
          role="alert"
          className="flex items-center gap-1.5 pt-1 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-danger-ink)]"
        >
          <AlertCircle size={12} strokeWidth={1.5} absoluteStrokeWidth className="shrink-0" />
          <span>{errorMessage ?? lastErrorRef.current}</span>
        </p>
      </ToneCollapse>
    </div>
  );
});

export const Input = ToneInput;
export type InputProps = ToneInputProps;
