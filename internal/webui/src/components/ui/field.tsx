"use client";
/* @tone-ui-primitive */

import { Field as BaseField } from "@base-ui/react/field";
import { AlertCircle } from "lucide-react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { ToneCollapse } from "@/components/ui/presence";

export type ToneFormErrorsMap = Record<string, string | string[] | undefined>;

/**
 * Shared validation error map propagated from `ToneForm` down to `ToneField`, `ToneInput`, and `ToneTextarea`.
 */
export const ToneFormErrorsContext = React.createContext<ToneFormErrorsMap | undefined>(undefined);

export interface ToneFieldContextValue {
  id: string;
  controlId: string;
  name?: string;
  labelId?: string;
  hasLabel?: boolean;
  descriptionId?: string;
  errorId?: string;
  describedBy?: string;
  errorMessage: React.ReactNode | null;
  invalid: boolean;
  disabled: boolean;
  required: boolean;
}

export const ToneFieldContext = React.createContext<ToneFieldContextValue | null>(null);

export function useToneFieldContext(): ToneFieldContextValue | null {
  return React.useContext(ToneFieldContext);
}

export function resolveToneFormError(
  errors: ToneFormErrorsMap | undefined,
  name?: string
): string | null {
  if (!errors || !name) return null;
  const entry = errors[name];
  if (typeof entry === "string" && entry.length > 0) return entry;
  if (Array.isArray(entry)) {
    const first = entry.find((item) => typeof item === "string" && item.length > 0);
    return first ?? null;
  }
  return null;
}

export function useToneFormError(name?: string): string | null {
  const errors = React.useContext(ToneFormErrorsContext);
  return resolveToneFormError(errors, name);
}

export interface ToneFieldLabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
  optionalLabel?: string;
}

/**
 * Accessible form field label wired to `@base-ui/react/field` and `ToneFieldContext`.
 */
export const ToneFieldLabel = React.forwardRef<HTMLLabelElement, ToneFieldLabelProps>(
  function ToneFieldLabel(
    { required: requiredProp, optionalLabel, htmlFor, className = "", style, children, ...rest },
    ref
  ) {
    const field = useToneFieldContext();
    const isRequired = requiredProp ?? field?.required ?? false;
    const isDisabled = field?.disabled ?? false;

    return (
      <BaseField.Label
        ref={ref}
        id={rest.id ?? field?.labelId}
        htmlFor={htmlFor ?? field?.controlId}
        style={{ fontFamily: "var(--tone-font-sans)", ...style }}
        className={toneCn(
          "inline-flex items-center gap-1 text-[length:var(--tone-text-caption)] leading-snug font-medium text-[var(--tone-ink-secondary)] select-none",
          isDisabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
          className
        )}
        {...rest}
      >
        <span>{children}</span>
        {isRequired && (
          <span aria-hidden="true" className="text-[var(--tone-danger)]">
            *
          </span>
        )}
        {!isRequired && optionalLabel && (
          <span className="text-[length:var(--tone-text-sm)] font-normal text-[var(--tone-ink-muted)]">
            {optionalLabel}
          </span>
        )}
      </BaseField.Label>
    );
  }
);

ToneFieldLabel.displayName = "ToneFieldLabel";

export interface ToneFieldDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}

/**
 * Concise helper description tied to a field control via `aria-describedby`.
 */
export const ToneFieldDescription = React.forwardRef<
  HTMLParagraphElement,
  ToneFieldDescriptionProps
>(function ToneFieldDescription({ id, className = "", style, children, ...rest }, ref) {
  const field = useToneFieldContext();
  return (
    <BaseField.Description
      ref={ref}
      id={id ?? field?.descriptionId}
      style={{ fontFamily: "var(--tone-font-sans)", ...style }}
      className={toneCn(
        "text-[length:var(--tone-text-caption)] leading-relaxed text-[var(--tone-ink-muted)]",
        className
      )}
      {...rest}
    >
      {children}
    </BaseField.Description>
  );
});

ToneFieldDescription.displayName = "ToneFieldDescription";

export interface ToneFieldErrorProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Explicit error text; falls back to the nearest `ToneField` or `ToneForm` error for this field name. */
  message?: React.ReactNode | null;
  forceShow?: boolean;
}

/**
 * Accessible field validation alert wired to `@base-ui/react/field` and `ToneForm` errors.
 */
export const ToneFieldError = React.forwardRef<HTMLDivElement, ToneFieldErrorProps>(
  function ToneFieldError(
    { id, message, forceShow, className = "", style, children, ...rest },
    ref
  ) {
    const field = useToneFieldContext();
    const resolvedMessage = children ?? message ?? field?.errorMessage ?? null;
    const isOpen = Boolean(resolvedMessage) || Boolean(forceShow);
    const lastMessageRef = React.useRef<React.ReactNode>(resolvedMessage);
    if (resolvedMessage) {
      lastMessageRef.current = resolvedMessage;
    }
    const displayMessage = resolvedMessage ?? lastMessageRef.current;

    if (!isOpen && !displayMessage) {
      return (
        <BaseField.Error
          ref={ref}
          id={id ?? field?.errorId}
          role="alert"
          style={{ fontFamily: "var(--tone-font-sans)", ...style }}
          className={toneCn(
            "flex items-center gap-1.5 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-danger-ink)]",
            className
          )}
          {...rest}
        />
      );
    }

    return (
      <ToneCollapse open={isOpen} unmountOnExit>
        <BaseField.Error
          ref={ref}
          id={id ?? field?.errorId}
          match={true}
          role="alert"
          style={{ fontFamily: "var(--tone-font-sans)", ...style }}
          className={toneCn(
            "flex items-center gap-1.5 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-danger-ink)]",
            className
          )}
          {...rest}
        >
          <AlertCircle size={12} strokeWidth={1.5} absoluteStrokeWidth className="shrink-0" />
          <span>{displayMessage}</span>
        </BaseField.Error>
      </ToneCollapse>
    );
  }
);

ToneFieldError.displayName = "ToneFieldError";

export interface ToneFieldProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  name?: string;
  htmlFor?: string;
  controlId?: string;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  description?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  optionalLabel?: string;
  disabled?: boolean;
  invalid?: boolean;
  orientation?: "vertical" | "horizontal";
  children?: React.ReactNode;
}

/**
 * Accessible form field wrapper powered by `@base-ui/react/field`, binding labels, hints,
 * descriptions, and `ToneForm` validation errors cleanly to any nested Tone control.
 */
export const ToneField = React.forwardRef<HTMLDivElement, ToneFieldProps>(function ToneField(
  {
    name,
    htmlFor,
    controlId: controlIdProp,
    label,
    hint,
    description,
    error,
    required = false,
    optionalLabel,
    disabled = false,
    invalid: invalidProp,
    orientation = "vertical",
    className = "",
    style,
    children,
    ...rest
  },
  ref
) {
  const autoId = React.useId();
  const childExplicitId =
    React.isValidElement(children) &&
    children.type !== React.Fragment &&
    typeof (children.props as Record<string, unknown>).id === "string"
      ? ((children.props as Record<string, unknown>).id as string)
      : undefined;
  const controlId = controlIdProp ?? htmlFor ?? childExplicitId ?? `tone-field-${autoId}`;
  const formError = useToneFormError(name);

  const explicitError =
    error !== undefined && error !== null && typeof error !== "boolean" ? error : null;
  const resolvedError = explicitError ?? (error === false ? null : formError);
  const isInvalid = invalidProp ?? (Boolean(error) || Boolean(resolvedError));

  const hasLabel = label !== undefined && label !== null;
  const labelId = hasLabel ? `${controlId}-label` : undefined;
  const descriptionId = description ? `${controlId}-desc` : undefined;
  const errorId = resolvedError ? `${controlId}-err` : undefined;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

  const ctxValue = React.useMemo<ToneFieldContextValue>(
    () => ({
      id: controlId,
      controlId,
      name,
      labelId,
      hasLabel,
      descriptionId,
      errorId,
      describedBy,
      errorMessage: resolvedError,
      invalid: isInvalid,
      disabled,
      required,
    }),
    [
      controlId,
      name,
      labelId,
      hasLabel,
      descriptionId,
      errorId,
      describedBy,
      resolvedError,
      isInvalid,
      disabled,
      required,
    ]
  );

  // Enhance a single direct child control (e.g. ToneSelect, ToneCombobox, ToneDatePicker) with
  // id and ARIA links while letting composable multi-child fields (ToneFieldLabel + ToneInput + ToneFieldError) pass through untouched.
  const enhancedChildren = React.useMemo(() => {
    if (!React.isValidElement(children) || children.type === React.Fragment) return children;
    const childProps = children.props as Record<string, unknown>;
    const nextProps: Record<string, unknown> = {};
    if (childProps.id === undefined) nextProps.id = controlId;
    if (describedBy) {
      const existing =
        typeof childProps["aria-describedby"] === "string"
          ? childProps["aria-describedby"].trim()
          : "";
      if (!existing) {
        nextProps["aria-describedby"] = describedBy;
      } else {
        const merged = Array.from(
          new Set([...existing.split(/\s+/), ...describedBy.split(/\s+/)])
        ).join(" ");
        if (merged !== existing) nextProps["aria-describedby"] = merged;
      }
    }
    if (isInvalid && childProps["aria-invalid"] === undefined) {
      nextProps["aria-invalid"] = true;
    }
    if (required && childProps["aria-required"] === undefined) {
      nextProps["aria-required"] = true;
    }
    return Object.keys(nextProps).length > 0 ? React.cloneElement(children, nextProps) : children;
  }, [children, controlId, describedBy, isInvalid, required]);

  const showShorthandHeader =
    (label !== undefined && label !== null) || (hint !== undefined && hint !== null);
  const hasShorthandErrorSlot =
    label !== undefined || error !== undefined || Boolean(resolvedError && explicitError !== null);

  return (
    <ToneFieldContext.Provider value={ctxValue}>
      <BaseField.Root
        ref={ref}
        name={name}
        disabled={disabled}
        invalid={isInvalid}
        style={{ fontFamily: "var(--tone-font-sans)", ...style }}
        className={toneCn(
          orientation === "horizontal"
            ? "grid grid-cols-1 items-start gap-2 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4"
            : "flex min-w-0 flex-col gap-1.5",
          className
        )}
        {...rest}
      >
        {showShorthandHeader && (
          <div
            className={toneCn(
              "flex items-baseline justify-between gap-2",
              orientation === "horizontal" && "sm:pt-2"
            )}
          >
            {label !== undefined && label !== null ? (
              <ToneFieldLabel required={required} optionalLabel={optionalLabel}>
                {label}
              </ToneFieldLabel>
            ) : (
              <span />
            )}
            {hint !== undefined && hint !== null && (
              <span className="shrink-0 text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
                {hint}
              </span>
            )}
          </div>
        )}

        {orientation === "horizontal" ? (
          <div className="flex min-w-0 flex-col gap-1.5">
            {enhancedChildren}
            {description !== undefined && description !== null && (
              <ToneFieldDescription>{description}</ToneFieldDescription>
            )}
            {hasShorthandErrorSlot && <ToneFieldError message={resolvedError} />}
          </div>
        ) : (
          <>
            {enhancedChildren}
            {description !== undefined && description !== null && (
              <ToneFieldDescription>{description}</ToneFieldDescription>
            )}
            {hasShorthandErrorSlot && <ToneFieldError message={resolvedError} />}
          </>
        )}
      </BaseField.Root>
    </ToneFieldContext.Provider>
  );
});

ToneField.displayName = "ToneField";

export const Field = ToneField;
export const FieldLabel = ToneFieldLabel;
export const FieldDescription = ToneFieldDescription;
export const FieldError = ToneFieldError;
export type FieldProps = ToneFieldProps;
export type FieldLabelProps = ToneFieldLabelProps;
export type FieldDescriptionProps = ToneFieldDescriptionProps;
export type FieldErrorProps = ToneFieldErrorProps;
