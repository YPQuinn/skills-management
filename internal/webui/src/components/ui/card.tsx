"use client";
/* @tone-ui-primitive */

import * as React from "react";
import { toneCn } from "@/lib/tone-cn";

export type ToneCardVariant = "default" | "subtle";
export type ToneCardRadius = "md" | "lg";

export interface ToneCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: ToneCardVariant;
  /** Concentric outer radius step (`"lg"` 16px default, `"md"` 10px for compact cards). */
  radius?: ToneCardRadius;
  interactive?: boolean;
}

export const ToneCard = React.forwardRef<HTMLDivElement, ToneCardProps>(function ToneCard(
  {
    variant = "default",
    radius = "lg",
    interactive = false,
    className = "",
    children,
    style,
    ...props
  },
  ref
) {
  const isSubtle = variant === "subtle";
  const radiusVar = radius === "md" ? "var(--tone-radius-md)" : "var(--tone-radius-lg)";

  return (
    <div
      ref={ref}
      data-slot="card"
      data-variant={variant}
      data-radius={radius}
      data-interactive={interactive ? "true" : undefined}
      style={
        {
          "--tone-card-radius": radiusVar,
          "--tone-parent-radius": radiusVar,
          "--tone-parent-pad": "4px",
          "--tone-radius-concentric": `max(calc(${radiusVar} - 4px), 2px)`,
          ...style,
        } as React.CSSProperties
      }
      className={toneCn(
        "tone-card min-w-0 text-[var(--tone-ink)]",
        isSubtle && "tone-card-subtle",
        radius === "md" ? "rounded-[var(--tone-radius-md)]" : "rounded-[var(--tone-radius-lg)]",
        interactive && "tone-hover-card cursor-pointer",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});

ToneCard.displayName = "ToneCard";

export const ToneCardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(function ToneCardHeader({ className = "", children, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={toneCn(
        "flex items-start justify-between gap-3 px-[var(--tone-card-p)] pt-[calc(var(--tone-card-p)*0.8)] pb-[calc(var(--tone-card-p)*0.4)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});

ToneCardHeader.displayName = "ToneCardHeader";

export const ToneCardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(function ToneCardTitle({ className = "", children, ...props }, ref) {
  return (
    <h3
      ref={ref}
      className={toneCn(
        "text-[length:var(--tone-text-base)] font-semibold tracking-[var(--tone-tracking-heading)] text-[var(--tone-ink)]",
        className
      )}
      {...props}
    >
      {children}
    </h3>
  );
});

ToneCardTitle.displayName = "ToneCardTitle";

export const ToneCardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(function ToneCardDescription({ className = "", children, ...props }, ref) {
  return (
    <p
      ref={ref}
      className={toneCn(
        "text-[length:var(--tone-text-caption)] leading-relaxed text-[var(--tone-ink-muted)]",
        className
      )}
      {...props}
    >
      {children}
    </p>
  );
});

ToneCardDescription.displayName = "ToneCardDescription";

export const ToneCardAction = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(function ToneCardAction({ className = "", children, ...props }, ref) {
  return (
    <div ref={ref} className={toneCn("flex shrink-0 items-center gap-1.5", className)} {...props}>
      {children}
    </div>
  );
});

ToneCardAction.displayName = "ToneCardAction";

export const ToneCardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(function ToneCardContent({ className = "", children, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={toneCn("px-[var(--tone-card-p)] pb-[calc(var(--tone-card-p)*0.85)]", className)}
      {...props}
    >
      {children}
    </div>
  );
});

ToneCardContent.displayName = "ToneCardContent";

export const ToneCardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(function ToneCardFooter({ className = "", children, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={toneCn(
        "flex flex-wrap items-center justify-between gap-2 border-t border-[var(--tone-border)] px-[var(--tone-card-p)] py-[calc(var(--tone-card-p)*0.6)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
});

ToneCardFooter.displayName = "ToneCardFooter";

export const Card = ToneCard;
export const CardHeader = ToneCardHeader;
export const CardTitle = ToneCardTitle;
export const CardDescription = ToneCardDescription;
export const CardAction = ToneCardAction;
export const CardContent = ToneCardContent;
export const CardFooter = ToneCardFooter;
export type CardVariant = ToneCardVariant;
export type CardRadius = ToneCardRadius;
export type CardProps = ToneCardProps;
