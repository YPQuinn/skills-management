"use client";
/* @tone-ui-primitive */

import { motion } from "motion/react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { triggerToneSound } from "@/lib/tone-format";
import { resolveToneTransition, TONE_SPRING_SNAPPY } from "@/lib/tone-motion";
import { mergeRefs, ToneGlassSwap, useToneGlassContext, useToneMotionMode } from "@/lib/tone-runtime";
import { ToneSpinner } from "@/components/ui/spinner";

export interface ToneButtonGroupContextValue {
  attached: boolean;
  orientation: "horizontal" | "vertical";
  groupId?: string;
  hoveredId?: string | null;
  setHoveredId?: (id: string | null) => void;
}

export const ToneButtonGroupContext = React.createContext<ToneButtonGroupContextValue | null>(null);

export type ToneButtonVariant =
  | "primary"
  | "secondary"
  | "ghost"
  | "destructive"
  | "link"
  | "accent";
export type ToneButtonSize = "xs" | "sm" | "md" | "lg" | "icon" | "icon-sm" | "icon-lg";

export interface ToneButtonVariantClassOptions {
  inAttachedGroup?: boolean;
  insideFloating?: boolean;
  /** Omit button press/hover rules when styling a split-button outer shell whose segments handle interaction. */
  shellOnly?: boolean;
}

/**
 * Single source of truth for Tone UI button semantic surfaces shared by
 * `ToneButton`, `ToneSplitButton`, and `ToneStatefulButton`.
 */
export function getToneButtonVariantClass(
  variant: ToneButtonVariant,
  options: ToneButtonVariantClassOptions = {}
): string {
  const { inAttachedGroup = false, insideFloating = false, shellOnly = false } = options;

  if (inAttachedGroup) {
    switch (variant) {
      case "primary":
        return "tone-pressable border-transparent bg-[var(--tone-primary)] text-[var(--tone-ink-on-primary)] font-semibold hover:bg-[var(--tone-primary-hover)]";
      case "accent":
        return "tone-pressable border-transparent bg-[var(--tone-accent-solid)] text-[var(--tone-ink-on-accent)] font-semibold hover:bg-[var(--tone-accent-solid-hover)]";
      case "secondary":
      case "ghost":
        return "tone-pressable border-transparent bg-transparent text-[var(--tone-ink-secondary)] hover:text-[var(--tone-ink)]";
      case "destructive":
        return "tone-pressable border-transparent bg-transparent text-[var(--tone-danger-ink)] hover:bg-[var(--tone-danger-soft)]";
      case "link":
        return "border-transparent bg-transparent text-[var(--tone-accent-ink)] underline-offset-4 transition-colors duration-[var(--tone-dur-micro)] ease-[var(--tone-ease-out)] hover:underline px-1";
    }
  }

  switch (variant) {
    case "primary":
      return shellOnly
        ? "tone-bevel-cta border-transparent bg-[var(--tone-primary)] text-[var(--tone-ink-on-primary)] shadow-[var(--tone-bevel-primary)]"
        : "tone-pressable tone-bevel-cta border-transparent bg-[var(--tone-primary)] text-[var(--tone-ink-on-primary)] shadow-[var(--tone-bevel-primary)] hover:bg-[var(--tone-primary-hover)] active:bg-[var(--tone-primary-active)] active:shadow-[var(--tone-bevel-pressed)]";
    case "accent":
      return shellOnly
        ? "tone-bevel-cta border-transparent bg-[var(--tone-accent-solid)] text-[var(--tone-ink-on-accent)] shadow-[var(--tone-bevel-solid)]"
        : "tone-pressable tone-bevel-cta border-transparent bg-[var(--tone-accent-solid)] text-[var(--tone-ink-on-accent)] shadow-[var(--tone-bevel-solid)] hover:bg-[var(--tone-accent-solid-hover)] active:bg-[var(--tone-accent-active)] active:shadow-[var(--tone-bevel-pressed)]";
    case "secondary":
      if (insideFloating) {
        return shellOnly
          ? "border-[var(--tone-border)] bg-[var(--tone-bg-subtle)] text-[var(--tone-ink)] shadow-none"
          : "tone-pressable border-[var(--tone-border)] bg-[var(--tone-bg-subtle)] text-[var(--tone-ink)] shadow-none hover:bg-[var(--tone-bg-hover)]";
      }
      return shellOnly
        ? "border-[var(--tone-border-strong)] bg-[var(--tone-bg-surface)] text-[var(--tone-ink)] shadow-[var(--tone-shadow-xs)]"
        : "tone-pressable border-[var(--tone-border-strong)] bg-[var(--tone-bg-surface)] text-[var(--tone-ink)] shadow-[var(--tone-shadow-xs)] hover:bg-[var(--tone-bg-hover)]";
    case "ghost":
      return shellOnly
        ? "border-transparent bg-transparent text-[var(--tone-ink-secondary)]"
        : "tone-pressable bg-transparent text-[var(--tone-ink-secondary)] border-transparent hover:bg-[var(--tone-bg-hover)] hover:text-[var(--tone-ink)]";
    case "destructive":
      return shellOnly
        ? "tone-bevel-cta border-transparent bg-[var(--tone-danger-solid)] text-[var(--tone-ink-on-danger)] shadow-[var(--tone-bevel-solid)]"
        : "tone-pressable tone-bevel-cta border-transparent bg-[var(--tone-danger-solid)] text-[var(--tone-ink-on-danger)] shadow-[var(--tone-bevel-solid)] hover:bg-[var(--tone-danger-solid-hover)] active:shadow-[var(--tone-bevel-pressed)]";
    case "link":
      return "tone-link bg-transparent text-[var(--tone-accent-ink)] border-transparent px-1 transition-colors duration-[var(--tone-dur-micro)] ease-[var(--tone-ease-out)]";
  }
}

export interface ToneButtonRenderState {
  disabled: boolean;
  loading: boolean;
  variant: ToneButtonVariant;
  size: ToneButtonSize;
}

export type ToneButtonRenderProp =
  | React.ReactElement<Record<string, unknown>>
  | ((props: Record<string, unknown>, state: ToneButtonRenderState) => React.ReactElement);

export interface ToneButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ToneButtonVariant;
  size?: ToneButtonSize;
  loading?: boolean;
  /** Play opt-in micro-acoustic cue when `ToneSoundProvider` is enabled. */
  sound?: boolean;
  /** Optional key that animates label transitions with `ToneGlassSwap`. */
  swapKey?: string | number;
  /** @deprecated Compatibility prop kept as a no-op. */
  backdropRef?: React.RefObject<HTMLElement | null>;
  /** @deprecated Compatibility prop kept as a no-op. */
  cohesion?: boolean;
  /** Render a custom host element (e.g. `<a href="...">`, router `<Link>`, or `(props, state) => ReactElement`). */
  render?: ToneButtonRenderProp;
}

export const ToneButton = React.forwardRef<HTMLButtonElement, ToneButtonProps>(function ToneButton(
  {
    variant = "primary",
    size = "md",
    loading = false,
    disabled = false,
    sound = true,
    swapKey,
    backdropRef: _backdropRef,
    cohesion: _cohesion,
    render,
    type = "button",
    className = "",
    style,
    onClick,
    onPointerMove,
    onPointerDown,
    onPointerUp,
    onPointerCancel,
    onPointerLeave,
    onKeyDown,
    onKeyUp,
    onBlur,
    children,
    ...rest
  },
  ref
) {
  void _backdropRef;
  void _cohesion;
  const btnId = React.useId();
  const motionMode = useToneMotionMode();
  const glassCtx = useToneGlassContext();
  const groupCtx = React.useContext(ToneButtonGroupContext);
  const inAttachedGroup = Boolean(groupCtx?.attached);
  const ariaPressed = rest["aria-pressed"];
  const dataActive = (rest as Record<string, unknown>)["data-active"];
  const isGroupActive =
    inAttachedGroup &&
    (ariaPressed === true ||
      ariaPressed === "true" ||
      dataActive === "" ||
      dataActive === true ||
      dataActive === "true");
  const springTx = resolveToneTransition(TONE_SPRING_SNAPPY, motionMode);
  const isDisabled = disabled || loading;
  const isIconSize = size === "icon" || size === "icon-sm" || size === "icon-lg";

  const sizeClass: Record<ToneButtonSize, string> = inAttachedGroup
    ? {
        xs: "h-[calc(var(--tone-control-h-sm)-6px)] px-2.5 text-[length:var(--tone-text-sm)] gap-1 rounded-[var(--tone-radius-sm)] [&_svg]:size-3",
        sm: "h-[calc(var(--tone-control-h-sm)-4px)] px-3 text-[length:var(--tone-text-sm)] gap-1.5 rounded-[var(--tone-radius-sm)] [&_svg]:size-3.5",
        md: "h-[calc(var(--tone-control-h-md)-4px)] px-3.5 text-[length:var(--tone-text-caption)] gap-1.5 rounded-[var(--tone-radius-sm)] [&_svg]:size-[15px]",
        lg: "h-[calc(var(--tone-control-h-lg)-4px)] px-4.5 text-[length:var(--tone-text-base)] gap-2 rounded-[var(--tone-radius-md)] [&_svg]:size-[18px]",
        icon: "h-[calc(var(--tone-control-h-md)-4px)] w-[calc(var(--tone-control-h-md)-4px)] p-0 rounded-[var(--tone-radius-sm)] [&_svg]:size-4",
        "icon-sm":
          "h-[calc(var(--tone-control-h-sm)-4px)] w-[calc(var(--tone-control-h-sm)-4px)] p-0 rounded-[var(--tone-radius-sm)] [&_svg]:size-3.5",
        "icon-lg":
          "h-[calc(var(--tone-control-h-lg)-4px)] w-[calc(var(--tone-control-h-lg)-4px)] p-0 rounded-[var(--tone-radius-md)] [&_svg]:size-[18px]",
      }
    : {
        xs: "h-[calc(var(--tone-control-h-sm)-4px)] px-2.5 text-[length:var(--tone-text-sm)] gap-1 rounded-[var(--tone-radius-sm)] [&_svg]:size-3",
        sm: "h-[var(--tone-control-h-sm)] px-3 text-[length:var(--tone-text-sm)] gap-1.5 rounded-[var(--tone-radius-md)] [&_svg]:size-3.5",
        md: "h-[var(--tone-control-h-md)] px-4 text-[length:var(--tone-text-caption)] gap-1.5 rounded-[var(--tone-radius-md)] [&_svg]:size-[15px]",
        lg: "h-[var(--tone-control-h-lg)] px-5 text-[length:var(--tone-text-base)] gap-2 rounded-[var(--tone-radius-md)] [&_svg]:size-[18px]",
        icon: "h-[var(--tone-control-h-md)] w-[var(--tone-control-h-md)] p-0 rounded-[var(--tone-radius-md)] [&_svg]:size-4",
        "icon-sm":
          "h-[var(--tone-control-h-sm)] w-[var(--tone-control-h-sm)] p-0 rounded-[var(--tone-radius-md)] [&_svg]:size-3.5",
        "icon-lg":
          "h-[var(--tone-control-h-lg)] w-[var(--tone-control-h-lg)] p-0 rounded-[var(--tone-radius-md)] [&_svg]:size-[18px]",
      };

  const resolvedVariantClass = getToneButtonVariantClass(variant, {
    inAttachedGroup,
    insideFloating: glassCtx.isInsideFloating,
  });

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) {
      e.preventDefault();
      return;
    }
    if (sound) {
      if (variant === "primary" || variant === "accent") {
        triggerToneSound("tick");
      } else if (variant === "destructive") {
        triggerToneSound("pop");
      }
    }
    onClick?.(e);
  };

  const showGroupThumb =
    inAttachedGroup && isGroupActive && (variant === "ghost" || variant === "secondary");

  const showGroupHover =
    inAttachedGroup &&
    Boolean(groupCtx?.groupId) &&
    groupCtx?.hoveredId === btnId &&
    !showGroupThumb &&
    !isDisabled &&
    variant !== "primary" &&
    variant !== "accent";

  const groupActiveClass = showGroupThumb
    ? "border-transparent bg-transparent text-[var(--tone-ink)]"
    : "";

  const groupRadiusClass =
    size === "lg" || size === "icon-lg"
      ? "rounded-[var(--tone-radius-md)]"
      : "rounded-[var(--tone-radius-sm)]";

  const mergedClassName = toneCn(
    "tone-focus relative inline-flex items-center justify-center border font-medium whitespace-nowrap select-none [&_svg]:shrink-0",
    isIconSize && variant !== "link" && "tone-press-icon",
    !isIconSize && variant !== "link" && "tone-btn-optical",
    isDisabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
    sizeClass[size],
    resolvedVariantClass,
    groupActiveClass,
    className
  );

  const mergedStyle: React.CSSProperties = {
    fontFamily: "var(--tone-font-sans)",
    ...style,
  };

  const renderedChildren =
    swapKey !== undefined ? <ToneGlassSwap swapKey={swapKey}>{children}</ToneGlassSwap> : children;

  const content = (
    <>
      {showGroupHover && groupCtx?.groupId && (
        <motion.span
          layoutId={`${groupCtx.groupId}-hover`}
          layoutDependency={groupCtx.hoveredId}
          transition={springTx}
          aria-hidden="true"
          className={toneCn(
            "pointer-events-none absolute inset-0 bg-[var(--tone-bg-hover)]",
            groupRadiusClass
          )}
        />
      )}
      {showGroupThumb && groupCtx?.groupId && (
        <motion.span
          layoutId={`${groupCtx.groupId}-active`}
          transition={springTx}
          aria-hidden="true"
          className={toneCn(
            "tone-glass-pill-active pointer-events-none absolute inset-0",
            groupRadiusClass
          )}
        />
      )}
      <span
        className={toneCn(
          "tone-btn-label relative z-10 inline-flex w-full min-w-0 items-center [justify-content:inherit] gap-[inherit]",
          loading && "invisible"
        )}
      >
        {renderedChildren}
      </span>
      {loading && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <ToneSpinner
            size={size === "xs" ? "xs" : size === "lg" || size === "icon-lg" ? "md" : "sm"}
            role="presentation"
            aria-hidden="true"
            className="text-current"
          />
        </span>
      )}
    </>
  );

  const handleMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (inAttachedGroup && !isDisabled) {
      groupCtx?.setHoveredId?.(btnId);
    }
    rest.onMouseEnter?.(e);
  };

  if (typeof render === "function") {
    const renderState: ToneButtonRenderState = {
      disabled: isDisabled,
      loading,
      variant,
      size,
    };
    return render(
      {
        ...rest,
        ref,
        "data-tone-variant": variant,
        "data-variant": variant,
        "data-size": size,
        "data-loading": loading ? "true" : undefined,
        "data-disabled": isDisabled ? "true" : undefined,
        "aria-busy": loading || undefined,
        "aria-disabled": isDisabled || undefined,
        tabIndex: isDisabled ? -1 : rest.tabIndex,
        style: mergedStyle,
        className: mergedClassName,
        onClick: handleClick,
        onPointerMove,
        onPointerDown,
        onPointerUp,
        onPointerCancel,
        onPointerLeave,
        onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>) => {
          if (isDisabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            return;
          }
          onKeyDown?.(e);
        },
        onKeyUp,
        onBlur,
        onMouseEnter: handleMouseEnter,
        children: content,
      },
      renderState
    );
  }

  if (render && React.isValidElement(render)) {
    const renderProps = render.props as Record<string, unknown>;
    const existingRef =
      (renderProps.ref as React.Ref<HTMLButtonElement> | undefined) ??
      (render as unknown as { ref?: React.Ref<HTMLButtonElement> }).ref ??
      undefined;
    const isLinkLike = render.type === "a" || "href" in renderProps;
    const resolvedChildren =
      renderProps.children !== undefined ? (renderProps.children as React.ReactNode) : content;
    return React.cloneElement(render, {
      ...rest,
      ref: existingRef ? mergeRefs(ref, existingRef) : ref,
      "data-tone-variant": variant,
      "data-variant": variant,
      "data-size": size,
      "data-loading": loading ? "true" : undefined,
      "data-disabled": isDisabled ? "true" : undefined,
      "aria-busy": loading || undefined,
      "aria-disabled": isDisabled || undefined,
      ...(isDisabled && isLinkLike ? { href: undefined, tabIndex: -1 } : {}),
      style: { ...mergedStyle, ...(renderProps.style as React.CSSProperties | undefined) },
      className: toneCn(mergedClassName, renderProps.className as string | undefined),
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
        if (isDisabled) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        handleClick(e);
        if (typeof renderProps.onClick === "function") {
          (renderProps.onClick as (ev: React.MouseEvent<HTMLButtonElement>) => void)(e);
        }
      },
      onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
        onPointerMove?.(e);
        if (typeof renderProps.onPointerMove === "function") {
          (renderProps.onPointerMove as (ev: React.PointerEvent<HTMLButtonElement>) => void)(e);
        }
      },
      onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
        onPointerDown?.(e);
        if (typeof renderProps.onPointerDown === "function") {
          (renderProps.onPointerDown as (ev: React.PointerEvent<HTMLButtonElement>) => void)(e);
        }
      },
      onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
        onPointerUp?.(e);
        if (typeof renderProps.onPointerUp === "function") {
          (renderProps.onPointerUp as (ev: React.PointerEvent<HTMLButtonElement>) => void)(e);
        }
      },
      onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
        onPointerCancel?.(e);
        if (typeof renderProps.onPointerCancel === "function") {
          (renderProps.onPointerCancel as (ev: React.PointerEvent<HTMLButtonElement>) => void)(e);
        }
      },
      onPointerLeave: (e: React.PointerEvent<HTMLButtonElement>) => {
        onPointerLeave?.(e);
        if (typeof renderProps.onPointerLeave === "function") {
          (renderProps.onPointerLeave as (ev: React.PointerEvent<HTMLButtonElement>) => void)(e);
        }
      },
      onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>) => {
        if (isDisabled && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        onKeyDown?.(e);
        if (typeof renderProps.onKeyDown === "function") {
          (renderProps.onKeyDown as (ev: React.KeyboardEvent<HTMLButtonElement>) => void)(e);
        }
      },
      onKeyUp: (e: React.KeyboardEvent<HTMLButtonElement>) => {
        onKeyUp?.(e);
        if (typeof renderProps.onKeyUp === "function") {
          (renderProps.onKeyUp as (ev: React.KeyboardEvent<HTMLButtonElement>) => void)(e);
        }
      },
      onBlur: (e: React.FocusEvent<HTMLButtonElement>) => {
        onBlur?.(e);
        if (typeof renderProps.onBlur === "function") {
          (renderProps.onBlur as (ev: React.FocusEvent<HTMLButtonElement>) => void)(e);
        }
      },
      onMouseEnter: (e: React.MouseEvent<HTMLButtonElement>) => {
        handleMouseEnter(e);
        if (typeof renderProps.onMouseEnter === "function") {
          (renderProps.onMouseEnter as (ev: React.MouseEvent<HTMLButtonElement>) => void)(e);
        }
      },
      children: resolvedChildren,
    });
  }

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      data-tone-variant={variant}
      data-variant={variant}
      data-size={size}
      data-loading={loading ? "true" : undefined}
      data-disabled={isDisabled ? "true" : undefined}
      aria-busy={loading || undefined}
      onClick={handleClick}
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onPointerLeave={onPointerLeave}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={onBlur}
      style={mergedStyle}
      className={mergedClassName}
      {...rest}
      onMouseEnter={handleMouseEnter}
    >
      {content}
    </button>
  );
});

ToneButton.displayName = "ToneButton";

export const Button = ToneButton;
export type ButtonVariant = ToneButtonVariant;
export type ButtonSize = ToneButtonSize;
export type ButtonProps = ToneButtonProps;
