"use client";
/* @tone-ui-primitive */

import { Menu } from "@base-ui/react/menu";
import { Check, ChevronRight } from "lucide-react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { TONE_ICON_STROKE } from "@/components/ui/icons";
import { resolveBaseUiButtonTrigger, useModalStack, useToneBasePortal } from "@/lib/tone-portal";
import {
  isImeComposing,
  ToneGlassSurfaceProvider,
  triggerToneHaptic,
  useToneIsMobile,
  useToneLocale,
} from "@/lib/tone-runtime";
import { ToneButton } from "@/components/ui/button";
import { ToneKbd } from "@/components/ui/kbd";
import { ToneSheet } from "@/components/ui/sheet";

function ToneMenuCheckboxBox({
  checked,
  indicator,
}: {
  checked: boolean;
  indicator?: React.ReactNode;
}) {
  return (
    <span
      aria-hidden="true"
      className={toneCn(
        "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[var(--tone-radius-sm)] border transition-colors duration-[var(--tone-dur-micro)]",
        checked
          ? "border-[var(--tone-accent-solid)] bg-[var(--tone-accent-solid)] text-[var(--tone-ink-on-accent)] shadow-[var(--tone-bevel-solid)]"
          : "border-[var(--tone-border-control)] bg-[var(--tone-bg-surface)] shadow-[var(--tone-input-trough)]"
      )}
    >
      {indicator ??
        (checked && (
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path
              d="M2.4 6.2L4.9 8.7L9.6 3.5"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ))}
    </span>
  );
}

export interface ToneDropdownMenuRadioOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  shortcut?: string;
  disabled?: boolean;
}

export interface ToneDropdownMenuItem {
  type?: "item" | "separator" | "label" | "submenu" | "checkbox" | "radio-group";
  id?: string;
  label?: string;
  description?: string;
  icon?: React.ReactNode;
  shortcut?: string;
  destructive?: boolean;
  disabled?: boolean;
  /** For `type: "checkbox"` items. */
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** For `type: "radio-group"` items. */
  value?: string;
  onValueChange?: (value: string) => void;
  options?: ReadonlyArray<ToneDropdownMenuRadioOption>;
  onSelect?: () => void;
  children?: ReadonlyArray<ToneDropdownMenuItem>;
}

/**
 * Shared touch-optimized bottom action sheet renderer for mobile DropdownMenu & ContextMenu.
 */
export function renderToneMobileMenuSheetItems(
  items: ReadonlyArray<ToneDropdownMenuItem>,
  onClose: () => void,
  isZh: boolean
): React.ReactNode {
  const renderRows = (list: ReadonlyArray<ToneDropdownMenuItem>, depth = 0): React.ReactNode =>
    list.map((item, idx) => {
      if (item.type === "separator") {
        return (
          <div key={item.id ?? `msep-${depth}-${idx}`} className="h-px bg-[var(--tone-border)]" />
        );
      }
      if (item.type === "label") {
        return (
          <div
            key={item.id ?? `mlbl-${depth}-${idx}`}
            className="bg-[var(--tone-bg-subtle)] px-4 py-1.5 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-ink-muted)]"
          >
            {item.label}
          </div>
        );
      }
      if (item.type === "checkbox") {
        return (
          <button
            key={item.id ?? `mchk-${depth}-${idx}`}
            type="button"
            data-slot="menu-sheet-item"
            disabled={item.disabled}
            onClick={() => {
              if (item.disabled) return;
              triggerToneHaptic("selection");
              item.onCheckedChange?.(!item.checked);
              item.onSelect?.();
            }}
            className="tone-focus tone-tap-highlight-none flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-[length:var(--tone-text-base)] font-medium text-[var(--tone-ink)] transition-colors active:bg-[var(--tone-bg-hover)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {item.icon && <span className="shrink-0 opacity-75">{item.icon}</span>}
              <span className="truncate">{item.label}</span>
            </span>
            <ToneMenuCheckboxBox checked={Boolean(item.checked)} />
          </button>
        );
      }
      if (item.type === "radio-group" && item.options && item.options.length > 0) {
        return (
          <div
            key={item.id ?? `mrg-${depth}-${idx}`}
            className="divide-y divide-[var(--tone-border-subtle)]"
          >
            {item.label && (
              <div className="bg-[var(--tone-bg-subtle)] px-4 py-1.5 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-ink-muted)]">
                {item.label}
              </div>
            )}
            {item.options.map((opt) => {
              const selected = opt.value === item.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  data-slot="menu-sheet-item"
                  disabled={Boolean(item.disabled || opt.disabled)}
                  onClick={() => {
                    if (item.disabled || opt.disabled) return;
                    triggerToneHaptic("selection");
                    item.onValueChange?.(opt.value);
                    onClose();
                  }}
                  className="tone-focus tone-tap-highlight-none flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-[length:var(--tone-text-base)] font-medium text-[var(--tone-ink)] transition-colors active:bg-[var(--tone-bg-hover)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {opt.icon && <span className="shrink-0 opacity-75">{opt.icon}</span>}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {selected && (
                    <Check
                      size={15}
                      strokeWidth={1.5}
                      absoluteStrokeWidth
                      className="shrink-0 text-[var(--tone-ink)]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        );
      }
      if (item.children && item.children.length > 0) {
        return (
          <div
            key={item.id ?? `msub-${depth}-${idx}`}
            className="divide-y divide-[var(--tone-border-subtle)]"
          >
            {item.label && (
              <div className="bg-[var(--tone-bg-subtle)] px-4 py-1.5 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-ink-muted)]">
                {item.label}
              </div>
            )}
            {renderRows(item.children, depth + 1)}
          </div>
        );
      }
      return (
        <button
          key={item.id ?? `mitem-${depth}-${idx}`}
          type="button"
          data-slot="menu-sheet-item"
          disabled={item.disabled}
          onClick={() => {
            if (item.disabled) return;
            if (item.destructive) triggerToneHaptic("warning");
            onClose();
            item.onSelect?.();
          }}
          style={{
            color: item.destructive ? "var(--tone-danger-ink)" : "var(--tone-ink)",
          }}
          className="tone-focus tone-tap-highlight-none flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-[length:var(--tone-text-base)] font-medium transition-colors active:bg-[var(--tone-bg-hover)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            {item.icon && <span className="shrink-0 opacity-75">{item.icon}</span>}
            <span className="min-w-0">
              <span className="block truncate">{item.label}</span>
              {item.description && (
                <span className="block truncate text-[length:var(--tone-text-sm)] font-normal text-[var(--tone-ink-muted)]">
                  {item.description}
                </span>
              )}
            </span>
          </span>
        </button>
      );
    });

  return (
    <div className="space-y-2.5">
      <div className="divide-y divide-[var(--tone-border-subtle)] overflow-hidden rounded-[var(--tone-radius-lg)] border border-[var(--tone-border)] bg-[var(--tone-bg-subtle)]">
        {renderRows(items)}
      </div>
      <ToneButton
        variant="secondary"
        size="lg"
        onClick={onClose}
        className="tone-tap-highlight-none min-h-[46px] w-full justify-center font-semibold"
      >
        {isZh ? "取消" : "Cancel"}
      </ToneButton>
    </div>
  );
}

export function renderToneBaseMenuItems(
  items: ReadonlyArray<ToneDropdownMenuItem>,
  portal: ReturnType<typeof useToneBasePortal>,
  _insideGlass?: boolean
): React.ReactNode {
  return items.map((item, idx) => {
    if (item.type === "separator") {
      return (
        <Menu.Separator
          key={item.id ?? `sep-${idx}`}
          className="my-1 h-px bg-[var(--tone-border)]"
        />
      );
    }
    if (item.type === "label") {
      return (
        <div
          key={item.id ?? `lbl-${idx}`}
          className="px-2.5 py-1 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-ink-muted)]"
        >
          {item.label}
        </div>
      );
    }
    if (item.type === "checkbox") {
      const isChecked = Boolean(item.checked);
      return (
        <Menu.CheckboxItem
          key={item.id ?? `chk-${idx}`}
          checked={isChecked}
          disabled={item.disabled}
          onCheckedChange={(next) => {
            if (item.disabled) return;
            item.onCheckedChange?.(next);
            item.onSelect?.();
          }}
          className={toneCn(
            "tone-focus flex w-full items-center justify-between gap-3 rounded-[var(--tone-radius-sm)] px-2.5 py-1.5 text-left text-[length:var(--tone-text-caption)] text-[var(--tone-ink)] outline-none transition-colors data-[highlighted]:bg-[var(--tone-bg-hover)]",
            item.disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer"
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <ToneMenuCheckboxBox
              checked={isChecked}
              indicator={
                <Menu.CheckboxItemIndicator className="inline-flex items-center justify-center">
                  <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path
                      d="M2.4 6.2L4.9 8.7L9.6 3.5"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </Menu.CheckboxItemIndicator>
              }
            />
            {item.icon && <span className="shrink-0 opacity-75">{item.icon}</span>}
            <span className="truncate">{item.label}</span>
          </span>
          {item.shortcut && <ToneKbd>{item.shortcut}</ToneKbd>}
        </Menu.CheckboxItem>
      );
    }
    if (item.type === "radio-group" && item.options && item.options.length > 0) {
      return (
        <Menu.Group key={item.id ?? `rg-${idx}`}>
          {item.label && (
            <Menu.GroupLabel className="px-2.5 py-1 text-[length:var(--tone-text-sm)] font-medium text-[var(--tone-ink-muted)]">
              {item.label}
            </Menu.GroupLabel>
          )}
          <Menu.RadioGroup
            value={item.value}
            onValueChange={(next) => {
              if (typeof next === "string") item.onValueChange?.(next);
            }}
          >
            {item.options.map((opt) => (
              <Menu.RadioItem
                key={opt.value}
                value={opt.value}
                disabled={Boolean(item.disabled || opt.disabled)}
                className={toneCn(
                  "tone-focus flex w-full items-center justify-between gap-3 rounded-[var(--tone-radius-sm)] px-2.5 py-1.5 text-left text-[length:var(--tone-text-caption)] text-[var(--tone-ink)] outline-none transition-colors data-[highlighted]:bg-[var(--tone-bg-hover)]",
                  item.disabled || opt.disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer"
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {opt.icon && <span className="shrink-0 opacity-75">{opt.icon}</span>}
                  <span className="truncate">{opt.label}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {opt.shortcut && <ToneKbd>{opt.shortcut}</ToneKbd>}
                  <Menu.RadioItemIndicator className="inline-flex items-center justify-center text-[var(--tone-ink)]">
                    <Check size={14} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
                  </Menu.RadioItemIndicator>
                </span>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Group>
      );
    }
    if (item.children && item.children.length > 0) {
      return (
        <Menu.SubmenuRoot key={item.id ?? `sub-${idx}`}>
          <Menu.SubmenuTrigger
            disabled={item.disabled}
            className={toneCn(
              "tone-focus flex w-full items-center justify-between gap-3 rounded-[var(--tone-radius-sm)] px-2.5 py-1.5 text-left text-[length:var(--tone-text-caption)] text-[var(--tone-ink)] outline-none transition-colors data-[highlighted]:bg-[var(--tone-bg-hover)] data-[popup-open]:bg-[var(--tone-bg-hover)]",
              item.disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer"
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              {item.icon && <span className="shrink-0 opacity-75">{item.icon}</span>}
              <span className="truncate">{item.label}</span>
            </span>
            <ChevronRight
              size={13}
              strokeWidth={TONE_ICON_STROKE}
              absoluteStrokeWidth
              className="shrink-0 text-[var(--tone-ink-faint)]"
            />
          </Menu.SubmenuTrigger>
          <Menu.Portal container={portal.container}>
            <div
              data-tone-portal-layer="true"
              {...portal.attrs}
              className={portal.className || undefined}
              style={{
                display: "contents",
                ...(portal.inlineVars as React.CSSProperties),
              }}
            >
              <Menu.Positioner
                sideOffset={4}
                alignOffset={-4}
                collisionPadding={8}
                style={{ zIndex: "var(--tone-z-popover, 60)" }}
              >
                <Menu.Popup
                  data-tone-floating-popup="true"
                  data-tone-glass-host=""
                  data-tone-glass-surface="true"
                  style={{ fontFamily: "var(--tone-font-sans)" }}
                  className="tone-glass-floating tone-popup-motion relative max-w-[calc(100vw-16px)] min-w-[184px] overflow-visible rounded-[var(--tone-radius-lg)] border p-1.5 outline-none focus-visible:shadow-[var(--tone-shadow-focus)]"
                >
                  <div className="relative z-10">
                    <ToneGlassSurfaceProvider tier="floating">
                      {renderToneBaseMenuItems(item.children, portal)}
                    </ToneGlassSurfaceProvider>
                  </div>
                </Menu.Popup>
              </Menu.Positioner>
            </div>
          </Menu.Portal>
        </Menu.SubmenuRoot>
      );
    }
    return (
      <Menu.Item
        key={item.id ?? `item-${idx}`}
        disabled={item.disabled}
        onClick={() => {
          if (item.disabled) return;
          item.onSelect?.();
        }}
        className={toneCn(
          "tone-focus flex w-full items-center justify-between gap-3 rounded-[var(--tone-radius-sm)] px-2.5 py-1.5 text-left text-[length:var(--tone-text-caption)] outline-none transition-colors",
          item.destructive
            ? "text-[var(--tone-danger-ink)] data-[highlighted]:bg-[var(--tone-danger-soft)]"
            : "text-[var(--tone-ink)] data-[highlighted]:bg-[var(--tone-bg-hover)]",
          item.disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer"
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {item.icon && <span className="shrink-0 opacity-75">{item.icon}</span>}
          <span className="min-w-0">
            <span className="block truncate">{item.label}</span>
            {item.description && (
              <span className="block truncate text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
                {item.description}
              </span>
            )}
          </span>
        </span>
        {item.shortcut && <ToneKbd>{item.shortcut}</ToneKbd>}
      </Menu.Item>
    );
  });
}

export function ToneDropdownMenu({
  trigger,
  items,
  align = "end",
  side = "bottom",
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  mobileSheet = true,
  mobileTitle,
  forceMobileSheet = false,
  locale: localeProp,
  className = "",
}: {
  trigger: React.ReactNode;
  items: ReadonlyArray<ToneDropdownMenuItem>;
  align?: "start" | "end";
  side?: "bottom" | "top";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  mobileSheet?: boolean;
  mobileTitle?: string;
  forceMobileSheet?: boolean;
  locale?: "zh" | "en";
  className?: string;
}) {
  const portal = useToneBasePortal();
  const isMobile = useToneIsMobile();
  const locale = useToneLocale(localeProp);
  const isZh = locale === "zh";
  const useSheet = forceMobileSheet || (mobileSheet && isMobile);
  const isControlled = controlledOpen !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const resolvedOpen = isControlled ? controlledOpen : uncontrolledOpen;
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );
  const triggerSpec = resolveBaseUiButtonTrigger(trigger);
  const { zIndex: popupZIndex } = useModalStack(resolvedOpen && !useSheet, undefined, "floating");

  if (useSheet) {
    const wrappedTrigger = React.isValidElement(trigger) ? (
      React.cloneElement(
        trigger as React.ReactElement<{
          onClick?: React.MouseEventHandler;
          "aria-haspopup"?: React.AriaAttributes["aria-haspopup"];
          "aria-expanded"?: boolean;
        }>,
        {
          "aria-haspopup": "menu",
          "aria-expanded": resolvedOpen,
          onClick: (e: React.MouseEvent) => {
            const orig = (trigger.props as { onClick?: React.MouseEventHandler }).onClick;
            orig?.(e);
            if (!e.defaultPrevented) setOpen(true);
          },
        }
      )
    ) : (
      <span
        role="button"
        tabIndex={0}
        aria-haspopup="menu"
        aria-expanded={resolvedOpen}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (isImeComposing(e)) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className="inline-flex cursor-pointer"
      >
        {trigger}
      </span>
    );

    return (
      <span className={toneCn("inline-flex", className)}>
        {wrappedTrigger}
        <ToneSheet
          side="bottom"
          open={resolvedOpen}
          onClose={() => setOpen(false)}
          title={mobileTitle}
          locale={locale}
        >
          {renderToneMobileMenuSheetItems(items, () => setOpen(false), isZh)}
        </ToneSheet>
      </span>
    );
  }

  return (
    <span className={toneCn("inline-flex", className)}>
      <span ref={portal.probeRef} style={{ display: "none" }} aria-hidden="true" />
      <Menu.Root
        modal={false}
        open={isControlled ? controlledOpen : undefined}
        defaultOpen={defaultOpen}
        onOpenChange={(next) => {
          if (!isControlled) setUncontrolledOpen(next);
          onOpenChange?.(next);
        }}
      >
        <Menu.Trigger render={triggerSpec.render} nativeButton={triggerSpec.nativeButton}>
          {triggerSpec.children}
        </Menu.Trigger>
        <Menu.Portal container={portal.container}>
          <div
            data-tone-portal-layer="true"
            {...portal.attrs}
            className={portal.className || undefined}
            style={{
              display: "contents",
              ...(portal.inlineVars as React.CSSProperties),
            }}
          >
            <Menu.Positioner
              side={side}
              align={align}
              sideOffset={6}
              collisionPadding={8}
              style={{ zIndex: popupZIndex }}
            >
              <Menu.Popup
                data-tone-floating-popup="true"
                data-tone-glass-host=""
                data-tone-glass-surface="true"
                style={{ fontFamily: "var(--tone-font-sans)" }}
                className="tone-glass-floating tone-popup-motion relative max-w-[calc(100vw-16px)] min-w-[192px] overflow-visible rounded-[var(--tone-radius-lg)] border p-1.5 outline-none focus-visible:shadow-[var(--tone-shadow-focus)]"
              >
                <div className="relative z-10">
                  <ToneGlassSurfaceProvider tier="floating">
                    {renderToneBaseMenuItems(items, portal)}
                  </ToneGlassSurfaceProvider>
                </div>
              </Menu.Popup>
            </Menu.Positioner>
          </div>
        </Menu.Portal>
      </Menu.Root>
    </span>
  );
}

export const DropdownMenu = ToneDropdownMenu;
export type DropdownMenuItem = ToneDropdownMenuItem;
