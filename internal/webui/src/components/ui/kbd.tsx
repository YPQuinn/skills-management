"use client";
/* @tone-ui-primitive */

import * as React from "react";
import { toneCn } from "@/lib/tone-cn";

export interface ToneKbdProps extends React.HTMLAttributes<HTMLElement> {
  inverted?: boolean;
}

export const ToneKbd = React.forwardRef<HTMLElement, ToneKbdProps>(function ToneKbd(
  { children, inverted = false, className = "", style, ...rest },
  ref
) {
  return (
    <kbd
      ref={ref}
      style={{ fontFamily: "var(--tone-font-kbd)", ...style }}
      className={toneCn(
        "tone-tabular inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[var(--tone-radius-sm)] border px-1.5 align-middle text-[length:var(--tone-text-xs)] leading-none font-medium whitespace-nowrap select-none",
        inverted
          ? "border-current/25 bg-current/12 text-current"
          : "tone-kbd border-[var(--tone-border-control)] text-[var(--tone-ink-secondary)]",
        className
      )}
      {...rest}
    >
      {children}
    </kbd>
  );
});

ToneKbd.displayName = "ToneKbd";

export const Kbd = ToneKbd;
export type KbdProps = ToneKbdProps;
