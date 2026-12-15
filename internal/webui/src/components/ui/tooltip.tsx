"use client";
/* @tone-ui-primitive */

import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import * as React from "react";
import { useModalStack, useToneBasePortal } from "@/lib/tone-portal";
import { ToneGlassSurfaceProvider } from "@/lib/tone-runtime";
import { ToneKbd } from "@/components/ui/kbd";

export function ToneTooltipProvider({
  delay = 280,
  closeDelay = 80,
  timeout = 400,
  children,
}: {
  delay?: number;
  closeDelay?: number;
  timeout?: number;
  children: React.ReactNode;
}) {
  return (
    <BaseTooltip.Provider delay={delay} closeDelay={closeDelay} timeout={timeout}>
      {children}
    </BaseTooltip.Provider>
  );
}

export function ToneTooltip({
  content,
  shortcut,
  side = "top",
  align = "center",
  delay,
  closeDelay,
  disabled = false,
  children,
}: {
  content: React.ReactNode;
  shortcut?: string;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  delay?: number;
  closeDelay?: number;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const portal = useToneBasePortal();
  const triggerEl = React.isValidElement(children) ? children : null;
  const [open, setOpen] = React.useState(false);
  const isSuppressed = disabled || content === null || content === undefined || content === "";
  const effectiveOpen = isSuppressed ? false : open;
  const { zIndex: stackZ } = useModalStack(effectiveOpen, undefined, "floating");

  return (
    <span className="contents">
      <span ref={portal.probeRef} style={{ display: "none" }} aria-hidden="true" />
      <BaseTooltip.Root
        disabled={isSuppressed}
        open={effectiveOpen}
        onOpenChange={(next) => setOpen(isSuppressed ? false : next)}
      >
        {triggerEl ? (
          <BaseTooltip.Trigger delay={delay} closeDelay={closeDelay} render={triggerEl} />
        ) : (
          <BaseTooltip.Trigger
            delay={delay}
            closeDelay={closeDelay}
            render={<span className="inline-flex" />}
          >
            {children}
          </BaseTooltip.Trigger>
        )}
        {!isSuppressed && (
          <BaseTooltip.Portal container={portal.container}>
            <div
              data-tone-portal-layer="true"
              {...portal.attrs}
              className={portal.className || undefined}
              style={{
                display: "contents",
                ...(portal.inlineVars as React.CSSProperties),
              }}
            >
              <BaseTooltip.Positioner
                side={side}
                align={align}
                sideOffset={6}
                collisionPadding={8}
                style={{ zIndex: Math.max(stackZ, 80) }}
              >
                <BaseTooltip.Popup
                  data-tone-floating-popup="true"
                  data-tone-glass-host=""
                  data-tone-glass-surface="true"
                  style={{ fontFamily: "var(--tone-font-sans)" }}
                  className="tone-glass-floating tone-popup-motion inline-flex w-max max-w-[min(280px,calc(100vw-24px))] items-center gap-1.5 rounded-[var(--tone-radius-md)] border px-2.5 py-1 text-[length:var(--tone-text-sm)] leading-snug font-medium text-[var(--tone-ink)] outline-none focus-visible:shadow-[var(--tone-shadow-focus)]"
                >
                  <ToneGlassSurfaceProvider tier="floating">
                    <span className="min-w-0 break-words">{content}</span>
                    {shortcut && <ToneKbd className="shrink-0">{shortcut}</ToneKbd>}
                  </ToneGlassSurfaceProvider>
                </BaseTooltip.Popup>
              </BaseTooltip.Positioner>
            </div>
          </BaseTooltip.Portal>
        )}
      </BaseTooltip.Root>
    </span>
  );
}

export const TooltipProvider = ToneTooltipProvider;
export const Tooltip = ToneTooltip;
