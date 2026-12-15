"use client";
/* @tone-ui-primitive */

import * as React from "react";
import { toneCn } from "@/lib/tone-cn";

export interface ToneSkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  rounded?: "sm" | "md" | "lg" | "full";
  variant?: "default" | "text" | "circle";
  lines?: number;
}

export const ToneSkeleton = React.forwardRef<HTMLDivElement, ToneSkeletonProps>(
  function ToneSkeleton(
    { className = "", rounded = "md", variant = "default", lines = 3, ...rest },
    ref
  ) {
    const rClass = {
      sm: "rounded-[var(--tone-radius-sm)]",
      md: "rounded-[var(--tone-radius-md)]",
      lg: "rounded-[var(--tone-radius-lg)]",
      full: "rounded-full",
    }[rounded];

    if (variant === "text") {
      const count = Math.max(1, Math.min(8, Math.round(lines)));
      return (
        <div
          ref={ref}
          aria-hidden="true"
          className={toneCn("w-full space-y-2", className)}
          {...rest}
        >
          {Array.from({ length: count }, (_, idx) => (
            <div
              key={idx}
              style={{
                // Coordinate multi-line shimmer wave smoothly from top to bottom
                ["--tone-skel-delay" as string]: `${Math.min(idx, 5) * 90}ms`,
              }}
              className={toneCn(
                "tone-skeleton h-3.5 after:opacity-80 after:[animation-delay:var(--tone-skel-delay)]",
                rClass,
                idx === count - 1 && count > 1 ? "w-3/4" : "w-full"
              )}
            />
          ))}
        </div>
      );
    }

    if (variant === "circle") {
      return (
        <div
          ref={ref}
          aria-hidden="true"
          data-variant="circle"
          className={toneCn("tone-skeleton h-10 w-10 shrink-0 rounded-full", className)}
          {...rest}
        />
      );
    }

    return (
      <div
        ref={ref}
        aria-hidden="true"
        className={toneCn("tone-skeleton after:opacity-80", rClass, className || "h-4 w-full")}
        {...rest}
      />
    );
  }
);

ToneSkeleton.displayName = "ToneSkeleton";

export const Skeleton = ToneSkeleton;
export type SkeletonProps = ToneSkeletonProps;
