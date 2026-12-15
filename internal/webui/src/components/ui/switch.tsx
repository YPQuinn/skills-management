"use client";
/* @tone-ui-primitive */

import { Switch as BaseSwitch } from "@base-ui/react/switch";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { type ToneLocale, triggerToneSound } from "@/lib/tone-format";
import { triggerToneHaptic, useToneLocale, useToneMotionMode } from "@/lib/tone-runtime";
import { useToneFieldContext, useToneFormError } from "@/components/ui/field";

export interface ToneSwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  tone?: "primary" | "accent";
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
}

export const ToneSwitch = React.forwardRef<HTMLButtonElement, ToneSwitchProps>(function ToneSwitch(
  {
    checked: controlledChecked,
    defaultChecked = false,
    onCheckedChange,
    label,
    description,
    tone = "accent",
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
  },
  forwardedRef
) {
  const isZh = useToneLocale(localeProp) === "zh";
  const motionMode = useToneMotionMode();
  const reduced = motionMode !== "normal";
  const fieldCtx = useToneFieldContext();
  const explicitAriaLabel = ariaLabelKebab ?? ariaLabel;
  const resolvedLabelledBy =
    ariaLabelledbyProp ?? (!label && !explicitAriaLabel ? fieldCtx?.labelId : undefined);
  const resolvedAriaLabel =
    explicitAriaLabel ??
    label ??
    (resolvedLabelledBy || fieldCtx?.hasLabel ? undefined : isZh ? "开关" : "Toggle switch");
  const resolvedName = name ?? fieldCtx?.name;
  const formError = useToneFormError(resolvedName);
  const autoId = React.useId();
  const switchId = idProp ?? fieldCtx?.controlId ?? autoId;
  const effectiveDisabled = Boolean(disabledProp ?? fieldCtx?.disabled);
  const effectiveRequired = Boolean(requiredProp ?? fieldCtx?.required);
  const isAriaInvalid = ariaInvalidProp === true || ariaInvalidProp === "true";
  const hasError = isAriaInvalid || Boolean(fieldCtx?.invalid) || Boolean(!fieldCtx && formError);
  const describedBy =
    [ariaDescribedbyProp, fieldCtx?.descriptionId, fieldCtx?.errorId].filter(Boolean).join(" ") ||
    undefined;

  const [uncontrolledChecked, setUncontrolledChecked] = React.useState<boolean>(defaultChecked);
  const [pressed, setPressed] = React.useState(false);
  const isControlled = controlledChecked !== undefined;
  const checked = isControlled ? controlledChecked : uncontrolledChecked;

  const dragRef = React.useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    moved: boolean;
  }>({ active: false, pointerId: -1, startX: 0, moved: false });
  const suppressClickRef = React.useRef(false);
  const suppressTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
    };
  }, []);

  const commitChecked = React.useCallback(
    (next: boolean) => {
      if (effectiveDisabled) return;
      if (next !== checked) {
        if (haptic) triggerToneHaptic("selection");
        if (sound) triggerToneSound(next ? "toggle-on" : "toggle-off");
      }
      if (!isControlled) setUncontrolledChecked(next);
      onCheckedChange?.(next);
    },
    [checked, effectiveDisabled, haptic, isControlled, onCheckedChange, sound]
  );

  React.useEffect(() => {
    if (!pressed) return;
    const stop = () => {
      setPressed(false);
      dragRef.current.active = false;
    };
    window.addEventListener("pointerup", stop, { passive: true });
    window.addEventListener("pointercancel", stop, { passive: true });
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, [pressed]);

  const activeTrackBg = hasError
    ? "var(--tone-danger-solid)"
    : tone === "primary"
      ? "var(--tone-primary)"
      : "var(--tone-accent)";

  const thumbTranslateX = checked ? 18 : 0;
  const thumbTransform = `translate3d(${thumbTranslateX}px, 0, 0)${!reduced && pressed ? " scaleX(1.2)" : ""}`;

  const control = (
    <BaseSwitch.Root
      ref={forwardedRef}
      id={switchId}
      name={resolvedName}
      value={value}
      required={effectiveRequired}
      checked={checked}
      disabled={effectiveDisabled}
      data-tone={tone}
      aria-label={resolvedAriaLabel}
      aria-invalid={hasError || undefined}
      aria-describedby={describedBy}
      aria-labelledby={resolvedLabelledBy}
      onCheckedChange={(next) => {
        if (suppressClickRef.current) return;
        commitChecked(next);
      }}
      onPointerDown={(e) => {
        if (effectiveDisabled) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        setPressed(true);
        dragRef.current = { active: true, pointerId: e.pointerId, startX: e.clientX, moved: false };
        try {
          e.currentTarget.setPointerCapture?.(e.pointerId);
        } catch {
          // Ignore synthetic pointer events
        }
      }}
      onPointerMove={(e) => {
        const d = dragRef.current;
        if (!d.active || d.pointerId !== e.pointerId || effectiveDisabled) return;
        const dx = e.clientX - d.startX;
        if (Math.abs(dx) >= 8) {
          d.moved = true;
          const next = dx > 0;
          if (next !== checked) {
            suppressClickRef.current = true;
            if (suppressTimerRef.current !== null) {
              window.clearTimeout(suppressTimerRef.current);
            }
            suppressTimerRef.current = window.setTimeout(() => {
              suppressTimerRef.current = null;
              suppressClickRef.current = false;
            }, 90);
            commitChecked(next);
          }
        }
      }}
      onPointerUp={(e) => {
        if (dragRef.current.pointerId === e.pointerId) {
          dragRef.current.active = false;
          setPressed(false);
          try {
            if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
              e.currentTarget.releasePointerCapture?.(e.pointerId);
            }
          } catch {
            // Ignore synthetic pointer events
          }
        }
      }}
      onPointerCancel={(e) => {
        if (dragRef.current.pointerId === e.pointerId) {
          dragRef.current.active = false;
          setPressed(false);
          try {
            if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
              e.currentTarget.releasePointerCapture?.(e.pointerId);
            }
          } catch {
            // Ignore synthetic pointer events
          }
        }
      }}
      style={{
        backgroundColor: checked ? activeTrackBg : "var(--tone-switch-track)",
      }}
      className={toneCn(
        "tone-switch tone-focus relative inline-flex h-[22px] w-[40px] shrink-0 cursor-pointer touch-none items-center rounded-full p-[2px] select-none",
        effectiveDisabled && (label ? "cursor-not-allowed" : "cursor-not-allowed opacity-55"),
        !label && className
      )}
    >
      <BaseSwitch.Thumb
        style={{
          transformOrigin: checked ? "right center" : "left center",
          transform: thumbTransform,
        }}
        className="tone-switch-thumb pointer-events-none block h-[18px] w-[18px] rounded-full"
      />
    </BaseSwitch.Root>
  );

  if (!label) return control;

  return (
    <label
      htmlFor={switchId}
      data-multiline={description ? "true" : undefined}
      style={{ "--tone-control-size": "var(--tone-switch-h, 22px)" } as React.CSSProperties}
      className={toneCn(
        "tone-control-row select-none",
        effectiveDisabled ? "cursor-not-allowed opacity-55" : "cursor-pointer",
        className
      )}
    >
      <span className="tone-control-row-leading inline-flex shrink-0">{control}</span>
      <span className="tone-control-row-body flex flex-col gap-0.5">
        <span
          className={toneCn(
            "text-[length:var(--tone-text-caption)] leading-snug text-[var(--tone-ink)]",
            description ? "font-medium" : "font-normal"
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
});

export const Switch = ToneSwitch;
