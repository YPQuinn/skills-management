"use client";
/* @tone-ui-primitive */

import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";

export interface ToneScrollAreaProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: "vertical" | "horizontal" | "both";
  viewportClassName?: string;
  scrollbarVisibility?: "hover" | "always";
  /** Feather top & bottom viewport edges dynamically while overflowing vertically (default `true`). */
  fadeEdges?: boolean;
}

/**
 * Cross-platform thin scrollbar container powered by `@base-ui/react/scroll-area` with dynamic edge fade masks.
 */
export const ToneScrollArea = React.forwardRef<HTMLDivElement, ToneScrollAreaProps>(
  function ToneScrollArea(
    {
      orientation = "vertical",
      viewportClassName = "",
      scrollbarVisibility = "hover",
      fadeEdges = true,
      className = "",
      style,
      children,
      ...rest
    },
    ref
  ) {
    const showVertical = orientation === "vertical" || orientation === "both";
    const showHorizontal = orientation === "horizontal" || orientation === "both";

    const barVisibilityClass =
      scrollbarVisibility === "always"
        ? "opacity-100"
        : "opacity-0 transition-opacity duration-[var(--tone-dur-control)] data-[hovering]:opacity-100 data-[scrolling]:opacity-100";

    return (
      <BaseScrollArea.Root
        ref={ref}
        style={style}
        className={toneCn("relative overflow-hidden", className)}
        {...rest}
      >
        <BaseScrollArea.Viewport
          className={toneCn(
            "tone-focus h-full w-full overscroll-contain rounded-[inherit]",
            !showHorizontal && "overflow-x-hidden",
            fadeEdges && showVertical && "tone-scroll-viewport-fade",
            viewportClassName
          )}
        >
          <BaseScrollArea.Content
            style={!showHorizontal ? { minWidth: 0 } : undefined}
            className={showHorizontal ? "min-w-full" : "w-full min-w-0"}
          >
            {children}
          </BaseScrollArea.Content>
        </BaseScrollArea.Viewport>

        {showVertical && (
          <BaseScrollArea.Scrollbar
            orientation="vertical"
            className={toneCn(
              "pointer-events-none flex w-2.5 justify-center bg-transparent p-[2px] select-none data-[hovering]:pointer-events-auto data-[scrolling]:pointer-events-auto",
              barVisibilityClass
            )}
          >
            <BaseScrollArea.Thumb className="w-1.5 rounded-full bg-[var(--tone-border-strong)] transition-colors hover:bg-[var(--tone-ink-faint)] active:bg-[var(--tone-ink-muted)]" />
          </BaseScrollArea.Scrollbar>
        )}

        {showHorizontal && (
          <BaseScrollArea.Scrollbar
            orientation="horizontal"
            className={toneCn(
              "pointer-events-none flex h-2.5 items-center bg-transparent p-[2px] select-none data-[hovering]:pointer-events-auto data-[scrolling]:pointer-events-auto",
              barVisibilityClass
            )}
          >
            <BaseScrollArea.Thumb className="h-1.5 rounded-full bg-[var(--tone-border-strong)] transition-colors hover:bg-[var(--tone-ink-faint)] active:bg-[var(--tone-ink-muted)]" />
          </BaseScrollArea.Scrollbar>
        )}

        {orientation === "both" && <BaseScrollArea.Corner />}
      </BaseScrollArea.Root>
    );
  }
);

ToneScrollArea.displayName = "ToneScrollArea";

export const ScrollArea = ToneScrollArea;
export type ScrollAreaProps = ToneScrollAreaProps;
