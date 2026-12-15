"use client";
/* @tone-ui-primitive */

import { Toast as BaseToast } from "@base-ui/react/toast";
import { AlertTriangle, Check, Cpu, Info, X, XCircle } from "lucide-react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { type ToneLocale, triggerToneSound } from "@/lib/tone-format";
import { TONE_ICON_STROKE } from "@/components/ui/icons";
import { TonePortal } from "@/lib/tone-portal";
import { ToneGlassSurfaceProvider, useIsomorphicLayoutEffect, useToneLocale } from "@/lib/tone-runtime";
import { ToneButton } from "@/components/ui/button";
import { ToneSpinner } from "@/components/ui/spinner";

export type ToneToastPosition =
  | "bottom-right"
  | "bottom-left"
  | "bottom-center"
  | "top-right"
  | "top-left"
  | "top-center"
  | "inline";

export interface ToneToastItem {
  id: string;
  title: string;
  /** Rich content (links, badges) renders unclamped; plain strings clamp to two lines. */
  description?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: "neutral" | "info" | "success" | "warning" | "destructive" | "ai";
  action?: { label: string; onClick: () => void };
  duration?: number;
  loading?: boolean;
  /** Set `false` to mute the optional Web Audio micro-acoustic cue even when globally enabled. */
  sound?: boolean;
}

export interface ToneToastPromiseMessages<T = unknown> {
  loading: string;
  success: string | ((data: T) => string);
  error: string | ((err: unknown) => string);
}

interface ToneToastData {
  tone?: ToneToastItem["tone"];
  icon?: React.ReactNode;
  action?: { label: string; onClick: () => void };
  loading?: boolean;
  sound?: boolean;
}

function playToneToastCue(tone?: ToneToastItem["tone"], sound?: boolean, loading?: boolean) {
  if (sound === false || loading) return;
  if (tone === "success") triggerToneSound("confirm");
  else if (tone === "destructive") triggerToneSound("error");
  else triggerToneSound("pop");
}

function toBaseToastOptions(item: Omit<ToneToastItem, "id">) {
  const tone = item.tone ?? "neutral";
  const timeout = item.duration ?? (item.loading ? 0 : 4200);
  return {
    title: item.title,
    description: item.description,
    type: tone,
    timeout,
    // Keep Base UI's internal viewport sr-only announcer on polite so `BaseToast.Root`
    // remains the single canonical `role="alert" aria-live="assertive"` node for destructive toasts.
    priority: "low" as const,
    data: {
      tone,
      icon: item.icon,
      action: item.action,
      loading: item.loading,
      sound: item.sound,
    } satisfies ToneToastData,
  };
}

function toToneToastItem(t: BaseToast.Root.ToastObject<ToneToastData>): ToneToastItem {
  const data = t.data;
  const resolvedTitle =
    typeof t.title === "string" ? t.title : typeof t.title === "number" ? String(t.title) : "";
  const resolvedDescription = t.description ?? undefined;
  return {
    id: t.id,
    title: resolvedTitle,
    description: resolvedDescription,
    tone: data?.tone ?? (t.type as ToneToastItem["tone"]) ?? "neutral",
    icon: data?.icon,
    action: data?.action,
    duration: t.timeout,
    loading: data?.loading,
    sound: data?.sound,
  };
}

const globalToastManager = BaseToast.createToastManager<ToneToastData>();

function addToManager(
  manager: ReturnType<typeof BaseToast.createToastManager<ToneToastData>>,
  item: Omit<ToneToastItem, "id">
): string {
  playToneToastCue(item.tone, item.sound, item.loading);
  return manager.add(toBaseToastOptions(item));
}

function updateInManager(
  manager: ReturnType<typeof BaseToast.createToastManager<ToneToastData>>,
  id: string,
  patch: Partial<Omit<ToneToastItem, "id">>
): void {
  manager.update(id, (prev) => {
    const prevData = prev.data ?? {};
    const nextTone = patch.tone ?? prevData.tone ?? "neutral";
    const nextLoading = patch.loading ?? prevData.loading;
    const nextSound = patch.sound ?? prevData.sound;
    if (patch.loading === false) {
      playToneToastCue(nextTone, nextSound, false);
    }
    const nextTimeout =
      patch.duration !== undefined ? patch.duration : patch.loading === false ? 4200 : prev.timeout;
    return {
      ...(patch.title !== undefined ? { title: patch.title } : {}),
      ...(patch.description !== undefined ? { description: patch.description } : {}),
      type: nextTone,
      timeout: nextTimeout,
      priority: "low" as const,
      data: {
        tone: nextTone,
        icon: patch.icon !== undefined ? patch.icon : prevData.icon,
        action: patch.action !== undefined ? patch.action : prevData.action,
        loading: nextLoading,
        sound: nextSound,
      },
    };
  });
}

type ToneToastCallable = ((item: Omit<ToneToastItem, "id"> | string) => string) & {
  success: (title: string, opts?: Omit<ToneToastItem, "id" | "title" | "tone">) => string;
  error: (title: string, opts?: Omit<ToneToastItem, "id" | "title" | "tone">) => string;
  info: (title: string, opts?: Omit<ToneToastItem, "id" | "title" | "tone">) => string;
  warning: (title: string, opts?: Omit<ToneToastItem, "id" | "title" | "tone">) => string;
  loading: (title: string, opts?: Omit<ToneToastItem, "id" | "title" | "loading">) => string;
  update: (id: string, patch: Partial<Omit<ToneToastItem, "id">>) => void;
  dismiss: (id?: string) => void;
  promise: <T>(
    promiseOrFactory: Promise<T> | (() => Promise<T>),
    messages: ToneToastPromiseMessages<T>
  ) => Promise<T>;
};

/**
 * Imperative toast API backed by `@base-ui/react/toast` (`createToastManager`).
 * Works both inside and outside React components alongside `<ToneToaster />`.
 */
export const toneToast: ToneToastCallable = Object.assign(
  (item: Omit<ToneToastItem, "id"> | string) =>
    addToManager(globalToastManager, typeof item === "string" ? { title: item } : item),
  {
    success: (title: string, opts?: Omit<ToneToastItem, "id" | "title" | "tone">) =>
      addToManager(globalToastManager, { ...opts, title, tone: "success" }),
    error: (title: string, opts?: Omit<ToneToastItem, "id" | "title" | "tone">) =>
      addToManager(globalToastManager, { ...opts, title, tone: "destructive" }),
    info: (title: string, opts?: Omit<ToneToastItem, "id" | "title" | "tone">) =>
      addToManager(globalToastManager, { ...opts, title, tone: "info" }),
    warning: (title: string, opts?: Omit<ToneToastItem, "id" | "title" | "tone">) =>
      addToManager(globalToastManager, { ...opts, title, tone: "warning" }),
    loading: (title: string, opts?: Omit<ToneToastItem, "id" | "title" | "loading">) =>
      addToManager(globalToastManager, { duration: 0, ...opts, title, loading: true }),
    update: (id: string, patch: Partial<Omit<ToneToastItem, "id">>) =>
      updateInManager(globalToastManager, id, patch),
    dismiss: (id?: string) => globalToastManager.close(id),
    promise: <T,>(
      promiseOrFactory: Promise<T> | (() => Promise<T>),
      messages: ToneToastPromiseMessages<T>
    ): Promise<T> => {
      const id = addToManager(globalToastManager, {
        title: messages.loading,
        tone: "info",
        loading: true,
        duration: 0,
      });
      const p = typeof promiseOrFactory === "function" ? promiseOrFactory() : promiseOrFactory;
      p.then(
        (data) => {
          const title =
            typeof messages.success === "function" ? messages.success(data) : messages.success;
          updateInManager(globalToastManager, id, {
            title,
            tone: "success",
            loading: false,
            duration: 4200,
          });
        },
        (err) => {
          const title = typeof messages.error === "function" ? messages.error(err) : messages.error;
          updateInManager(globalToastManager, id, {
            title,
            tone: "destructive",
            loading: false,
            duration: 5000,
          });
        }
      );
      return p;
    },
  }
);

interface ToastContextValue {
  toasts: ToneToastItem[];
  toast: (item: Omit<ToneToastItem, "id">) => string;
  dismiss: (id?: string) => void;
  update: (id: string, patch: Partial<Omit<ToneToastItem, "id">>) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

const EMPTY_TOASTS: ToneToastItem[] = [];

export function useToneToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (ctx) return ctx;
  return {
    toasts: EMPTY_TOASTS,
    toast: (item: Omit<ToneToastItem, "id">) => addToManager(globalToastManager, item),
    dismiss: (id?: string) => globalToastManager.close(id),
    update: (id: string, patch: Partial<Omit<ToneToastItem, "id">>) =>
      updateInManager(globalToastManager, id, patch),
  };
}

function ToneToastRow({
  toast,
  index,
  offset,
  expanded,
  position,
  isTop,
  isLeft,
  locale,
  onMeasure,
  onDismiss,
}: {
  toast: BaseToast.Root.ToastObject<ToneToastData>;
  index: number;
  offset: number;
  expanded: boolean;
  position: ToneToastPosition;
  isTop: boolean;
  isLeft: boolean;
  locale?: ToneLocale;
  onMeasure: (id: string, height: number) => void;
  onDismiss: (id: string) => void;
}) {
  const isZh = useToneLocale(locale) === "zh";
  const ref = React.useRef<HTMLDivElement | null>(null);
  const item = toToneToastItem(toast);

  useIsomorphicLayoutEffect(() => {
    const el = ref.current;
    if (el) onMeasure(item.id, el.offsetHeight);
  }, [item.id, item.title, item.description, onMeasure]);

  const toastToneMeta = {
    neutral: { Icon: Info, colorClass: "text-[var(--tone-ink-muted)]" },
    info: { Icon: Info, colorClass: "text-[var(--tone-ink-secondary)]" },
    success: { Icon: Check, colorClass: "text-[var(--tone-ink-secondary)]" },
    warning: { Icon: AlertTriangle, colorClass: "text-[var(--tone-warning)]" },
    destructive: { Icon: XCircle, colorClass: "text-[var(--tone-danger)]" },
    ai: { Icon: Cpu, colorClass: "text-[var(--tone-ink-secondary)]" },
  }[item.tone ?? "neutral"];
  const ToneToastIcon = toastToneMeta.Icon;

  const visible = index < 3;
  const hasDescription = Boolean(item.description);
  const isAlert = item.tone === "destructive";
  const isEnding = toast.transitionStatus === "ending";

  const computeTopTransform = () => {
    if (isEnding) {
      return `translate3d(calc(var(--toast-swipe-movement-x, 0px) + ${isLeft ? -24 : 24}px), calc(${offset}px + var(--toast-swipe-movement-y, 0px)), 0) scale(0.96)`;
    }
    if (toast.transitionStatus === "starting") {
      return "translate3d(0, -100%, 0) scale(0.96)";
    }
    if (expanded) {
      return `translate3d(var(--toast-swipe-movement-x, 0px), calc(${offset}px + var(--toast-swipe-movement-y, 0px)), 0) scale(1)`;
    }
    return `translate3d(var(--toast-swipe-movement-x, 0px), calc(${index * 10}px + var(--toast-swipe-movement-y, 0px)), 0) scale(${Math.max(0.85, 1 - index * 0.05)})`;
  };

  const rowStyle: React.CSSProperties = {
    "--tone-toast-index": index,
    "--tone-toast-offset": `${offset}px`,
    zIndex: 40 - index,
    ...(isTop
      ? {
          top: 0,
          bottom: "auto",
          transformOrigin: "top center",
          transform: computeTopTransform(),
        }
      : {}),
  } as React.CSSProperties;

  return (
    <BaseToast.Root
      ref={ref}
      toast={toast}
      swipeDirection={
        isTop
          ? isLeft
            ? ["left", "up"]
            : ["right", "up"]
          : isLeft
            ? ["left", "down"]
            : ["right", "down"]
      }
      role={isAlert ? "alert" : "status"}
      aria-live={isAlert ? "assertive" : "polite"}
      aria-atomic="true"
      data-position={position}
      data-mounted={toast.transitionStatus !== "starting" ? "true" : "false"}
      data-expanded={expanded ? "true" : "false"}
      data-visible={visible ? "true" : "false"}
      data-removing={isEnding ? "true" : "false"}
      style={rowStyle}
      className="tone-toast touch-pan-y overflow-visible select-none"
    >
      <BaseToast.Content
        data-tone-glass-host=""
        data-tone-glass-surface="true"
        className="tone-glass-floating relative overflow-visible rounded-[var(--tone-radius-lg)] border px-3.5 py-2.5 text-[var(--tone-ink)]"
      >
        <ToneGlassSurfaceProvider tier="floating">
          <div
            className={`relative z-10 flex justify-between gap-2.5 transition-opacity duration-[var(--tone-dur-micro)] ${
              hasDescription ? "items-start" : "items-center"
            } ${!expanded && index > 0 ? "opacity-0" : "opacity-100"}`}
          >
            <div
              className={`flex min-w-0 gap-2 ${hasDescription ? "items-start" : "items-center"}`}
            >
              {item.loading ? (
                <ToneSpinner
                  size="sm"
                  role="presentation"
                  aria-hidden="true"
                  className={hasDescription ? "mt-0.5 shrink-0" : "shrink-0"}
                />
              ) : item.icon ? (
                <span
                  aria-hidden="true"
                  className={`flex shrink-0 items-center justify-center text-[var(--tone-ink-secondary)] ${hasDescription ? "mt-0.5" : ""}`}
                >
                  {item.icon}
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className={toneCn(
                    "flex shrink-0 items-center justify-center",
                    toastToneMeta.colorClass,
                    hasDescription ? "mt-0.5" : ""
                  )}
                >
                  <ToneToastIcon size={14} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <BaseToast.Title className="truncate text-[length:var(--tone-text-caption)] font-medium">
                  {item.title}
                </BaseToast.Title>
                {item.description && (
                  <BaseToast.Description
                    className={toneCn(
                      "mt-0.5 text-[length:var(--tone-text-sm)] leading-snug text-[var(--tone-ink-muted)]",
                      typeof item.description === "string" && "line-clamp-2"
                    )}
                  >
                    {item.description}
                  </BaseToast.Description>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {item.action && (
                <BaseToast.Action
                  onClick={() => {
                    item.action?.onClick();
                    onDismiss(item.id);
                  }}
                  render={<ToneButton variant="secondary" size="xs" />}
                >
                  {item.action.label}
                </BaseToast.Action>
              )}
              <BaseToast.Close
                aria-label={isZh ? "关闭通知" : "Dismiss toast"}
                render={
                  <ToneButton
                    variant="ghost"
                    size="icon-sm"
                    className="tone-overlay-close tone-touch-target"
                  />
                }
              >
                <X size={14} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
              </BaseToast.Close>
            </div>
          </div>
        </ToneGlassSurfaceProvider>
      </BaseToast.Content>
    </BaseToast.Root>
  );
}

const TONE_TOAST_POSITION_CLASS: Record<Exclude<ToneToastPosition, "inline">, string> = {
  "bottom-right": "right-4 bottom-[calc(5rem+var(--tone-safe-bottom))]",
  "bottom-left": "left-4 bottom-[calc(5rem+var(--tone-safe-bottom))]",
  "bottom-center": "left-1/2 -translate-x-1/2 bottom-[calc(5rem+var(--tone-safe-bottom))]",
  "top-right": "right-4 top-[calc(1rem+var(--tone-safe-top,0px))]",
  "top-left": "left-4 top-[calc(1rem+var(--tone-safe-top,0px))]",
  "top-center": "left-1/2 -translate-x-1/2 top-[calc(1rem+var(--tone-safe-top,0px))]",
};

function ToneToasterInner({
  children,
  manager,
  position,
  locale,
  className,
}: {
  children?: React.ReactNode;
  manager: ReturnType<typeof BaseToast.createToastManager<ToneToastData>>;
  position: ToneToastPosition;
  locale: ToneLocale;
  className: string;
}) {
  const isZh = locale === "zh";
  const toastManager = BaseToast.useToastManager<ToneToastData>();
  const rawToasts = toastManager.toasts;
  // Newest toast sits at index 0 to match stacked deck visual hierarchy
  const orderedToasts = React.useMemo(() => [...rawToasts].reverse(), [rawToasts]);
  const [expanded, setExpanded] = React.useState(false);
  const [heights, setHeights] = React.useState<Record<string, number>>({});

  const isTop = position.startsWith("top-");
  const isLeft = position.endsWith("-left");

  React.useEffect(() => {
    setHeights((prev) => {
      const activeIds = new Set(orderedToasts.map((t) => t.id));
      let changed = false;
      const next: Record<string, number> = {};
      for (const key of Object.keys(prev)) {
        if (activeIds.has(key)) next[key] = prev[key]!;
        else changed = true;
      }
      return changed ? next : prev;
    });
  }, [orderedToasts]);

  const dismiss = React.useCallback((id?: string) => manager.close(id), [manager]);
  const toast = React.useCallback(
    (item: Omit<ToneToastItem, "id">) => addToManager(manager, item),
    [manager]
  );
  const update = React.useCallback(
    (id: string, patch: Partial<Omit<ToneToastItem, "id">>) => updateInManager(manager, id, patch),
    [manager]
  );

  const handleMeasure = React.useCallback((id: string, height: number) => {
    setHeights((prev) => (prev[id] === height ? prev : { ...prev, [id]: height }));
  }, []);

  const offsets = React.useMemo(() => {
    const map: Record<string, number> = {};
    let acc = 0;
    for (const item of orderedToasts) {
      map[item.id] = acc;
      acc += (heights[item.id] ?? 44) + 10;
    }
    return map;
  }, [orderedToasts, heights]);

  const toneItems = React.useMemo(
    () => orderedToasts.map((t) => toToneToastItem(t)),
    [orderedToasts]
  );

  const ctxValue = React.useMemo<ToastContextValue>(
    () => ({ toasts: toneItems, toast, dismiss, update }),
    [toneItems, toast, dismiss, update]
  );

  const stackEl = (
    <div
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      onFocus={() => setExpanded(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setExpanded(false);
        }
      }}
      className={
        position === "inline"
          ? "tone-toast-stack isolate h-16 w-full max-w-sm"
          : "tone-toast-stack isolate h-14 w-full"
      }
    >
      {orderedToasts.length > 1 && position !== "inline" && (
        <div
          aria-hidden="true"
          className={toneCn(
            isTop
              ? "tone-edge-blur-top pointer-events-none fixed inset-x-0 top-0 -z-10 h-28"
              : "tone-edge-blur-bottom pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-28",
            "transition-opacity duration-[var(--tone-dur-control)] ease-[var(--tone-ease-out)]",
            expanded ? "opacity-100" : "opacity-0"
          )}
        >
          <div className="tone-edge-blur-slice" />
          <div className="tone-edge-blur-slice" />
          <div className="tone-edge-blur-slice" />
          <div className="tone-edge-blur-slice" />
        </div>
      )}
      {orderedToasts.map((item, idx) => (
        <ToneToastRow
          key={item.id}
          toast={item}
          index={idx}
          offset={offsets[item.id] ?? 0}
          expanded={expanded}
          position={position}
          isTop={isTop}
          isLeft={isLeft}
          locale={locale}
          onMeasure={handleMeasure}
          onDismiss={dismiss}
        />
      ))}
    </div>
  );

  return (
    <ToastContext.Provider value={ctxValue}>
      {children}
      {position === "inline" ? (
        <BaseToast.Viewport
          role="region"
          aria-label={isZh ? "通知消息" : "Notifications"}
          aria-live="polite"
          className={toneCn(orderedToasts.length === 0 && "sr-only", className)}
        >
          {orderedToasts.length > 0 ? stackEl : null}
        </BaseToast.Viewport>
      ) : (
        <TonePortal>
          <BaseToast.Viewport
            role="region"
            aria-label={isZh ? "通知消息" : "Notifications"}
            aria-live="polite"
            className={toneCn(
              "fixed z-[var(--tone-z-toast)] w-[min(340px,calc(100vw-2rem))]",
              TONE_TOAST_POSITION_CLASS[position],
              orderedToasts.length === 0 && "pointer-events-none h-0 overflow-hidden",
              className
            )}
          >
            {orderedToasts.length > 0 ? stackEl : null}
          </BaseToast.Viewport>
        </TonePortal>
      )}
    </ToastContext.Provider>
  );
}

export function ToneToaster({
  children,
  position = "bottom-right",
  locale: localeProp,
  className = "",
}: {
  children?: React.ReactNode;
  position?: ToneToastPosition;
  locale?: ToneLocale;
  className?: string;
}) {
  const locale = useToneLocale(localeProp);
  const localManagerRef = React.useRef<ReturnType<
    typeof BaseToast.createToastManager<ToneToastData>
  > | null>(null);
  if (position === "inline" && !localManagerRef.current) {
    localManagerRef.current = BaseToast.createToastManager<ToneToastData>();
  }
  const manager = position === "inline" ? localManagerRef.current! : globalToastManager;

  return (
    <BaseToast.Provider toastManager={manager} limit={6} timeout={4200}>
      <ToneToasterInner manager={manager} position={position} locale={locale} className={className}>
        {children}
      </ToneToasterInner>
    </BaseToast.Provider>
  );
}

export const Toaster = ToneToaster;
export type ToastPosition = ToneToastPosition;
