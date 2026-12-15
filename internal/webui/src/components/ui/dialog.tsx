"use client";
/* @tone-ui-primitive */

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { TONE_ICON_STROKE } from "@/components/ui/icons";
import { TonePortal, useModalStack, useToneBasePortal } from "@/lib/tone-portal";
import { ToneGlassSurfaceProvider, useToneIsMobile, useToneLocale } from "@/lib/tone-runtime";
import { useToneVisualViewport } from "@/lib/tone-visual-viewport";
import { ToneButton, type ToneButtonProps } from "@/components/ui/button";
import { ToneSheet } from "@/components/ui/sheet";

export type ToneDialogMaxWidth = "sm" | "md" | "lg" | "xl" | "2xl" | "full";
export type ToneDialogActionTone =
  | "primary"
  | "secondary"
  | "ghost"
  | "destructive"
  | "link"
  | "accent";

export interface ToneDialogActionProps extends Omit<ToneButtonProps, "variant"> {
  /** Semantic dialog action variant delegated directly to `ToneButton` (default `"secondary"`). */
  tone?: ToneDialogActionTone;
  /** Explicit `ToneButton` variant alias (takes precedence over `tone`). */
  variant?: ToneDialogActionTone;
}

/**
 * Thin semantic dialog action wrapper delegating directly to `ToneButton` so `ToneDialog`
 * and `ToneConfirmDialog` share identical button proportions, density tokens, and polarity.
 */
export const ToneDialogAction = React.forwardRef<HTMLButtonElement, ToneDialogActionProps>(
  function ToneDialogAction({ tone, variant, size = "md", className = "", ...rest }, ref) {
    const resolvedVariant: ToneDialogActionTone = variant ?? tone ?? "secondary";
    return (
      <ToneButton
        ref={ref}
        variant={resolvedVariant}
        size={size}
        className={toneCn("min-w-[84px] flex-1 sm:flex-initial", className)}
        {...rest}
      />
    );
  }
);

ToneDialogAction.displayName = "ToneDialogAction";

export interface ToneDialogProps {
  open: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;
  title?: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: ToneDialogMaxWidth;
  /** Automatically morph into a bottom `ToneSheet` on mobile `< 768px` viewports. */
  mobileSheet?: boolean;
  forceMobileSheet?: boolean;
  role?: "dialog" | "alertdialog";
  closeOnBackdropClick?: boolean;
  closeOnEscape?: boolean;
  closeDisabled?: boolean;
  ariaDescribedby?: string;
  "aria-describedby"?: string;
  locale?: "zh" | "en";
  className?: string;
}

export function ToneDialogHeader({
  className = "",
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={toneCn("flex items-start justify-between gap-3 px-6 pt-6 pb-2", className)}
      {...rest}
    >
      {children}
    </div>
  );
}

export function ToneDialogBody({
  className = "",
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-tone-dialog-body=""
      className={toneCn(
        "tone-scrollbar max-h-[min(calc(75dvh-var(--tone-keyboard-inset)),640px)] overflow-y-auto px-6 py-3",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function ToneDialogFooter({
  className = "",
  children,
  ...rest
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={toneCn(
        "flex flex-wrap items-center justify-end gap-2.5 px-6 pt-3 pb-6",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

const DIALOG_CONCENTRIC_STYLE = {
  "--tone-parent-radius": "22px",
  "--tone-parent-pad": "12px",
  "--tone-radius-concentric": "10px",
} as React.CSSProperties;

export function ToneDialog({
  open,
  onClose,
  onOpenChange,
  title,
  description,
  children,
  footer,
  maxWidth = "md",
  mobileSheet = false,
  forceMobileSheet = false,
  role = "dialog",
  closeOnBackdropClick: closeOnBackdropClickProp,
  closeOnEscape = true,
  closeDisabled = false,
  ariaDescribedby,
  "aria-describedby": ariaDescribedbyKebab,
  locale: localeProp,
  className = "",
}: ToneDialogProps) {
  const closeOnBackdropClick = closeOnBackdropClickProp ?? role !== "alertdialog";
  const hasBody =
    children !== null &&
    children !== undefined &&
    children !== false &&
    (!Array.isArray(children) ||
      children.some((c) => c !== null && c !== undefined && c !== false));
  const locale = useToneLocale(localeProp);
  const isZh = locale === "zh";
  const isMobile = useToneIsMobile();
  const useSheet = role !== "alertdialog" && (forceMobileSheet || (mobileSheet && isMobile));
  useToneVisualViewport({ enabled: open && !useSheet });
  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const portal = useToneBasePortal();
  const dialogId = React.useId();
  const titleId = title ? `${dialogId}-title` : undefined;
  const descriptionId = description ? `${dialogId}-desc` : undefined;
  const resolvedDescribedBy =
    [ariaDescribedbyKebab, ariaDescribedby, descriptionId].filter(Boolean).join(" ") || undefined;
  const handleClose = React.useCallback(() => {
    onClose?.();
    onOpenChange?.(false);
  }, [onClose, onOpenChange]);
  const { isTop, zIndex } = useModalStack(
    open && !useSheet,
    closeOnEscape && !closeDisabled ? handleClose : undefined,
    "modal"
  );

  const widthClass: Record<ToneDialogMaxWidth, string> = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-lg",
    xl: "max-w-xl",
    "2xl": "max-w-2xl",
    full: "max-w-[calc(100vw-2rem)]",
  };

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean, details: { reason: string; cancel: () => void }) => {
      if (nextOpen) return;
      if (closeDisabled) {
        details.cancel();
        return;
      }
      if (!isTop && (details.reason === "escape-key" || details.reason === "outside-press")) {
        details.cancel();
        return;
      }
      if (details.reason === "escape-key" && !closeOnEscape) {
        details.cancel();
        return;
      }
      if (details.reason === "outside-press" && !closeOnBackdropClick) {
        details.cancel();
        return;
      }
      handleClose();
    },
    [closeDisabled, isTop, closeOnEscape, closeOnBackdropClick, handleClose]
  );

  React.useEffect(() => {
    if (!open || useSheet || !isTop || !closeOnEscape || closeDisabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey && e.key === ".") {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, useSheet, isTop, closeOnEscape, closeDisabled, handleClose]);

  const resolveInitialFocus = React.useCallback((): HTMLElement | null => {
    const panel = panelRef.current;
    if (!panel) return null;
    const target = panel.querySelector<HTMLElement>(
      "[autofocus], [data-tone-dialog-body] input:not([disabled]), [data-tone-dialog-body] textarea:not([disabled]), [data-tone-dialog-body] select:not([disabled])"
    );
    return target ?? panel;
  }, []);

  if (useSheet) {
    return (
      <ToneSheet
        side="bottom"
        open={open}
        onClose={closeDisabled ? () => {} : handleClose}
        title={title}
        description={description}
        footer={footer}
        role={role}
        closeOnBackdropClick={closeOnBackdropClick && !closeDisabled}
        closeOnEscape={closeOnEscape && !closeDisabled}
        closeDisabled={closeDisabled}
        ariaDescribedby={ariaDescribedbyKebab ?? ariaDescribedby}
        locale={locale}
        className={className}
      >
        {children}
      </ToneSheet>
    );
  }

  const panelBody = (
    <div className="relative z-10 overflow-hidden rounded-[inherit]">
      <ToneGlassSurfaceProvider tier="floating">
        {title && (
          <div className="flex items-start justify-between gap-3 px-6 pt-6 pb-2">
            <div className="min-w-0 space-y-1">
              {portal.isInline ? (
                <h2
                  id={titleId}
                  className="truncate text-[length:var(--tone-text-base)] font-semibold tracking-[var(--tone-tracking-heading)]"
                >
                  {title}
                </h2>
              ) : role === "alertdialog" ? (
                <AlertDialog.Title
                  id={titleId}
                  className="truncate text-[length:var(--tone-text-base)] font-semibold tracking-[var(--tone-tracking-heading)]"
                >
                  {title}
                </AlertDialog.Title>
              ) : (
                <BaseDialog.Title
                  id={titleId}
                  className="truncate text-[length:var(--tone-text-base)] font-semibold tracking-[var(--tone-tracking-heading)]"
                >
                  {title}
                </BaseDialog.Title>
              )}
              {description &&
                (portal.isInline ? (
                  <p
                    id={descriptionId}
                    className="text-[length:var(--tone-text-caption)] leading-relaxed text-[var(--tone-ink-muted)]"
                  >
                    {description}
                  </p>
                ) : role === "alertdialog" ? (
                  <AlertDialog.Description
                    id={descriptionId}
                    className="text-[length:var(--tone-text-caption)] leading-relaxed text-[var(--tone-ink-muted)]"
                  >
                    {description}
                  </AlertDialog.Description>
                ) : (
                  <BaseDialog.Description
                    id={descriptionId}
                    className="text-[length:var(--tone-text-caption)] leading-relaxed text-[var(--tone-ink-muted)]"
                  >
                    {description}
                  </BaseDialog.Description>
                ))}
            </div>
            {portal.isInline ? (
              <ToneButton
                variant="ghost"
                size="icon-sm"
                disabled={closeDisabled}
                onClick={handleClose}
                aria-label={isZh ? "关闭对话框" : "Close dialog"}
                className="tone-overlay-close tone-touch-target"
              >
                <X size={14} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
              </ToneButton>
            ) : role === "alertdialog" ? (
              <AlertDialog.Close
                disabled={closeDisabled}
                render={
                  <ToneButton
                    variant="ghost"
                    size="icon-sm"
                    disabled={closeDisabled}
                    aria-label={isZh ? "关闭对话框" : "Close dialog"}
                    className="tone-overlay-close tone-touch-target"
                  />
                }
              >
                <X size={14} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
              </AlertDialog.Close>
            ) : (
              <BaseDialog.Close
                disabled={closeDisabled}
                render={
                  <ToneButton
                    variant="ghost"
                    size="icon-sm"
                    disabled={closeDisabled}
                    aria-label={isZh ? "关闭对话框" : "Close dialog"}
                    className="tone-overlay-close tone-touch-target"
                  />
                }
              >
                <X size={14} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
              </BaseDialog.Close>
            )}
          </div>
        )}
        {hasBody &&
          (title ? (
            <div
              data-tone-dialog-body=""
              className="tone-scrollbar max-h-[min(calc(75dvh-var(--tone-keyboard-inset)),640px)] overflow-y-auto px-6 py-3"
            >
              {children}
            </div>
          ) : (
            <div data-tone-dialog-body="">{children}</div>
          ))}
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 px-6 pt-3 pb-6">
            {footer}
          </div>
        )}
      </ToneGlassSurfaceProvider>
    </div>
  );

  // SSR / inline test mode fallback: preserves semantic dialog markup when Portal cannot mount.
  if (portal.isInline) {
    return (
      <TonePortal>
        {open && (
          <div
            role={role}
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={resolvedDescribedBy}
            onClick={closeOnBackdropClick && !closeDisabled ? handleClose : undefined}
            style={{
              backgroundColor: "var(--tone-scrim)",
              fontFamily: "var(--tone-font-sans)",
              zIndex,
            }}
            className="tone-modal-scrim fixed inset-0 flex items-center justify-center p-4 pb-[max(1rem,calc(1rem+var(--tone-keyboard-inset)))]"
          >
            <div
              ref={panelRef}
              tabIndex={-1}
              data-tone-glass-host=""
              data-tone-glass-surface="true"
              onClick={(e) => e.stopPropagation()}
              style={DIALOG_CONCENTRIC_STYLE}
              className={toneCn(
                "tone-glass-floating relative w-full overflow-visible rounded-[var(--tone-radius-xl)] border text-[var(--tone-ink)] outline-none focus-visible:shadow-[var(--tone-shadow-focus)]",
                widthClass[maxWidth],
                className
              )}
            >
              {panelBody}
            </div>
          </div>
        )}
      </TonePortal>
    );
  }

  if (role === "alertdialog") {
    return (
      <>
        <span ref={portal.probeRef} style={{ display: "none" }} aria-hidden="true" />
        <AlertDialog.Root open={open} onOpenChange={handleOpenChange}>
          <AlertDialog.Portal container={portal.container}>
            <div
              data-tone-portal-layer="true"
              {...portal.attrs}
              className={portal.className || undefined}
              style={{
                display: "contents",
                ...(portal.inlineVars as React.CSSProperties),
              }}
            >
              <AlertDialog.Backdrop
                onClick={closeOnBackdropClick && !closeDisabled ? handleClose : undefined}
                style={{
                  backgroundColor: "var(--tone-scrim)",
                  zIndex,
                }}
                className="tone-modal-scrim tone-scrim-motion fixed inset-0"
              />
              <AlertDialog.Viewport
                style={{
                  fontFamily: "var(--tone-font-sans)",
                  zIndex,
                }}
                className="pointer-events-none fixed inset-0 flex items-center justify-center p-4 pb-[max(1rem,calc(1rem+var(--tone-keyboard-inset)))]"
              >
                <AlertDialog.Popup
                  ref={panelRef}
                  initialFocus={resolveInitialFocus}
                  aria-labelledby={titleId}
                  aria-describedby={resolvedDescribedBy}
                  data-tone-glass-host=""
                  data-tone-glass-surface="true"
                  style={DIALOG_CONCENTRIC_STYLE}
                  className={toneCn(
                    "tone-glass-floating tone-dialog-motion pointer-events-auto relative w-full overflow-visible rounded-[var(--tone-radius-xl)] border text-[var(--tone-ink)] outline-none focus-visible:shadow-[var(--tone-shadow-focus)]",
                    widthClass[maxWidth],
                    className
                  )}
                >
                  {panelBody}
                </AlertDialog.Popup>
              </AlertDialog.Viewport>
            </div>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      </>
    );
  }

  return (
    <>
      <span ref={portal.probeRef} style={{ display: "none" }} aria-hidden="true" />
      <BaseDialog.Root
        open={open}
        modal={isTop}
        disablePointerDismissal={!closeOnBackdropClick || closeDisabled || !isTop}
        onOpenChange={handleOpenChange}
      >
        <BaseDialog.Portal container={portal.container}>
          <div
            data-tone-portal-layer="true"
            {...portal.attrs}
            className={portal.className || undefined}
            style={{
              display: "contents",
              ...(portal.inlineVars as React.CSSProperties),
            }}
          >
            <BaseDialog.Backdrop
              style={{
                backgroundColor: "var(--tone-scrim)",
                zIndex,
              }}
              className="tone-modal-scrim tone-scrim-motion fixed inset-0"
            />
            <BaseDialog.Viewport
              style={{
                fontFamily: "var(--tone-font-sans)",
                zIndex,
              }}
              className="pointer-events-none fixed inset-0 flex items-center justify-center p-4 pb-[max(1rem,calc(1rem+var(--tone-keyboard-inset)))]"
            >
              <BaseDialog.Popup
                ref={panelRef}
                initialFocus={resolveInitialFocus}
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={resolvedDescribedBy}
                data-tone-glass-host=""
                data-tone-glass-surface="true"
                style={DIALOG_CONCENTRIC_STYLE}
                className={toneCn(
                  "tone-glass-floating tone-dialog-motion pointer-events-auto relative w-full overflow-visible rounded-[var(--tone-radius-xl)] border text-[var(--tone-ink)] outline-none focus-visible:shadow-[var(--tone-shadow-focus)]",
                  widthClass[maxWidth],
                  className
                )}
              >
                {panelBody}
              </BaseDialog.Popup>
            </BaseDialog.Viewport>
          </div>
        </BaseDialog.Portal>
      </BaseDialog.Root>
    </>
  );
}

export const Dialog = ToneDialog;
export const DialogHeader = ToneDialogHeader;
export const DialogBody = ToneDialogBody;
export const DialogFooter = ToneDialogFooter;
export const DialogAction = ToneDialogAction;
export type DialogProps = ToneDialogProps;
export type DialogMaxWidth = ToneDialogMaxWidth;
export type DialogActionProps = ToneDialogActionProps;
export type DialogActionTone = ToneDialogActionTone;
