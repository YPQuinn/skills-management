"use client";

import { DirectionProvider as BaseDirectionProvider } from "@base-ui/react/direction-provider";
import {
  autoUpdate,
  computePosition,
  flip,
  offset as floatingOffset,
  type Placement as FloatingPlacement,
  shift,
  size as floatingSize,
} from "@floating-ui/react";
import * as React from "react";
import { createPortal } from "react-dom";
import { tinykeys, type KeybindingsMap } from "tinykeys";
import {
  isImeComposing,
  isToneMotionReduced,
  ToneLocaleContext,
  useIsomorphicLayoutEffect,
} from "@/lib/tone-runtime";

export {
  isImeComposing,
  isToneInstantMotion,
  isToneMotionReduced,
  mergeRefs,
  TONE_BREAKPOINTS,
  ToneGlassSurfaceProvider,
  ToneLocaleContext,
  triggerToneHaptic,
  useIsomorphicLayoutEffect,
  useReducedMotion,
  useToneContainerBelow,
  useToneInstantMotion,
  useToneIsMobile,
  useToneLocale,
  useToneMediaQuery,
  useToneMotionMode,
  useToneMotionTransition,
  useTonePillScrub,
  type ToneBreakpointKey,
  type ToneGlassSurfaceProviderProps,
  type TonePillScrubItem,
  type TonePillScrubOptions,
  type TonePillScrubResult,
  type ToneHapticKind,
} from "@/lib/tone-runtime";

/**
 * Provides default UI locale (`"zh"` or `"en"`) and optional Base UI writing direction
 * (`"ltr"` | `"rtl"`) to all Tone UI primitives.
 * Explicit component `locale` props always take precedence over this provider.
 */
export function ToneLocaleProvider({
  locale = "zh",
  dir = "ltr",
  children,
}: {
  locale?: "zh" | "en";
  dir?: "ltr" | "rtl";
  children: React.ReactNode;
}) {
  return (
    <BaseDirectionProvider direction={dir}>
      <ToneLocaleContext.Provider value={locale}>{children}</ToneLocaleContext.Provider>
    </BaseDirectionProvider>
  );
}

const TONE_INHERITED_DATA_ATTRS = [
  "data-tone-surface",
  "data-tone-glass-clarity",
  "data-tone-mode",
  "data-tone-density",
  "data-tone-font-size",
  "data-tone-motion",
] as const;

const TONE_SCOPE_ROOT_DATA_ATTRS = [
  "data-tn-brand",
  "data-tn-mode",
  "data-theme",
  "data-mode",
  "data-tone-mode",
] as const;

const TONE_SCOPE_ROOT_CLASSES = ["dark", "tn-prose-cjk"] as const;

const TONE_THEME_ATTR_FILTER: string[] = Array.from(
  new Set([...TONE_INHERITED_DATA_ATTRS, ...TONE_SCOPE_ROOT_DATA_ATTRS, "class"])
);
const TONE_THEME_ROOT_ATTR_FILTER: string[] = [...TONE_THEME_ATTR_FILTER, "style"];

/* Shared singleton MutationObserver for TonePortal / useToneBasePortal theme-scope sync.
 * Avoids N observers watching `style` on every animated intermediate ancestor. */
let toneThemeObserver: MutationObserver | null = null;
const toneThemeSubscribers = new Set<() => void>();
const toneThemeObservedCounts = new Map<HTMLElement, number>();
let toneThemeFlushScheduled = false;

function flushToneThemeSubscribers() {
  toneThemeFlushScheduled = false;
  toneThemeSubscribers.forEach((fn) => fn());
}

function scheduleToneThemeFlush() {
  if (toneThemeFlushScheduled || toneThemeSubscribers.size === 0) return;
  toneThemeFlushScheduled = true;
  if (typeof queueMicrotask === "function") {
    queueMicrotask(flushToneThemeSubscribers);
  } else {
    void Promise.resolve().then(flushToneThemeSubscribers);
  }
}

function rebuildToneThemeObserver() {
  if (toneThemeObserver) {
    toneThemeObserver.disconnect();
    toneThemeObserver = null;
  }
  if (
    typeof MutationObserver === "undefined" ||
    toneThemeSubscribers.size === 0 ||
    toneThemeObservedCounts.size === 0
  ) {
    return;
  }
  toneThemeObserver = new MutationObserver(scheduleToneThemeFlush);
  toneThemeObservedCounts.forEach((_count, node) => {
    if (!node.isConnected) return;
    const isRootLike =
      node === document.documentElement ||
      node === document.body ||
      node.hasAttribute("data-tn-brand") ||
      node.hasAttribute("data-tone-portal-root");
    toneThemeObserver?.observe(node, {
      attributes: true,
      attributeFilter: isRootLike ? TONE_THEME_ROOT_ATTR_FILTER : TONE_THEME_ATTR_FILTER,
    });
  });
}

function isToneThemeScopeElement(el: HTMLElement): boolean {
  for (const attr of TONE_INHERITED_DATA_ATTRS) {
    if (el.hasAttribute(attr)) return true;
  }
  for (const attr of TONE_SCOPE_ROOT_DATA_ATTRS) {
    if (el.hasAttribute(attr)) return true;
  }
  if (el.hasAttribute("data-tone-portal-root")) return true;
  for (const cls of TONE_SCOPE_ROOT_CLASSES) {
    if (el.classList.contains(cls)) return true;
  }
  return false;
}

function subscribeToneThemeScope(source: HTMLElement | null, onChange: () => void): () => void {
  if (typeof MutationObserver === "undefined" || typeof document === "undefined" || !source) {
    return () => {};
  }

  const targets = new Set<HTMLElement>([document.documentElement, document.body]);
  let el: HTMLElement | null = source;
  while (el && el !== document.body && el !== document.documentElement) {
    if (isToneThemeScopeElement(el)) {
      targets.add(el);
    }
    if (el.hasAttribute("data-tn-brand")) break;
    el = el.parentElement;
  }

  let needsRebuild = !toneThemeObserver;
  targets.forEach((node) => {
    const prev = toneThemeObservedCounts.get(node) ?? 0;
    toneThemeObservedCounts.set(node, prev + 1);
    if (prev === 0) needsRebuild = true;
  });
  toneThemeSubscribers.add(onChange);
  if (needsRebuild) rebuildToneThemeObserver();

  return () => {
    toneThemeSubscribers.delete(onChange);
    let shrunk = false;
    targets.forEach((node) => {
      const next = (toneThemeObservedCounts.get(node) ?? 1) - 1;
      if (next <= 0) {
        toneThemeObservedCounts.delete(node);
        shrunk = true;
      } else {
        toneThemeObservedCounts.set(node, next);
      }
    });
    if (toneThemeSubscribers.size === 0 || shrunk) {
      rebuildToneThemeObserver();
    }
  };
}

interface ToneInheritedThemeState {
  attrs: Record<string, string>;
  inlineVars: Record<string, string>;
  scopeAttrs: Record<string, string>;
  scopeClassName: string;
}

function isSameStringRecord(a: Record<string, string>, b: Record<string, string>): boolean {
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

function collectInheritedThemeState(
  source: HTMLElement | null,
  target?: HTMLElement | null
): ToneInheritedThemeState {
  const attrs: Record<string, string> = {};
  const inlineVars: Record<string, string> = {};
  const scopeAttrs: Record<string, string> = {};
  const scopeClasses = new Set<string>();
  if (!source) return { attrs, inlineVars, scopeAttrs, scopeClassName: "" };

  let el: HTMLElement | null = source;
  let explicitLightScope = false;
  while (el && el !== document.body && el !== document.documentElement) {
    for (const attr of TONE_INHERITED_DATA_ATTRS) {
      if (!(attr in attrs)) {
        const val = el.getAttribute(attr);
        if (val !== null) attrs[attr] = val;
      }
    }
    if (!target || !el.contains(target)) {
      for (const attr of TONE_SCOPE_ROOT_DATA_ATTRS) {
        if (!(attr in scopeAttrs)) {
          const val = el.getAttribute(attr);
          if (val !== null) {
            scopeAttrs[attr] = val;
            if (
              (attr === "data-theme" || attr === "data-tone-mode" || attr === "data-tn-mode") &&
              val === "light"
            ) {
              explicitLightScope = true;
            }
          }
        }
      }
      for (const cls of TONE_SCOPE_ROOT_CLASSES) {
        if (cls === "dark" && explicitLightScope) continue;
        if (el.classList.contains(cls)) scopeClasses.add(cls);
      }
    }
    if (el.style && el.style.length > 0) {
      for (let i = 0; i < el.style.length; i += 1) {
        const prop = el.style[i];
        if (prop && prop.startsWith("--tone-") && !(prop in inlineVars)) {
          inlineVars[prop] = el.style.getPropertyValue(prop);
        }
      }
    }
    if (el.hasAttribute("data-tn-brand")) break;
    el = el.parentElement;
  }
  return {
    attrs,
    inlineVars,
    scopeAttrs,
    scopeClassName: Array.from(scopeClasses).join(" "),
  };
}

function resolvePortalContainer(
  explicit?: HTMLElement | null,
  ctx?: HTMLElement | null,
  anchor?: HTMLElement | null,
  viewport = false
): HTMLElement | null {
  if (typeof document === "undefined") return null;
  if (explicit) return explicit;
  if (ctx) return ctx;
  if (viewport) return document.body;
  if (anchor) {
    const customRoot = anchor.closest<HTMLElement>("[data-tone-portal-root]");
    if (customRoot) return customRoot;
    const brandRoot = anchor.closest<HTMLElement>("[data-tn-brand]");
    if (brandRoot) return brandRoot;
  }
  return document.body;
}

export const TonePortalContext = React.createContext<HTMLElement | null>(null);
const TonePortalInlineContext = React.createContext<boolean>(false);
export const TonePortalOriginContext =
  React.createContext<React.RefObject<HTMLSpanElement | null> | null>(null);

/**
 * Optional portal root provider for custom shadow roots, micro-frontends, SSR tests, or ToneNote previews.
 */
export function TonePortalProvider({
  container = null,
  inline = false,
  children,
}: {
  container?: HTMLElement | null;
  inline?: boolean;
  children: React.ReactNode;
}) {
  return (
    <TonePortalContext.Provider value={container}>
      <TonePortalInlineContext.Provider value={inline}>{children}</TonePortalInlineContext.Provider>
    </TonePortalContext.Provider>
  );
}

/**
 * Resolves Base UI portal container (`TonePortalProvider ?? closest('[data-tone-portal-root]') ?? closest('[data-tn-brand]') ?? document.body`)
 * and captures inherited Tone theme attributes/variables for scoped previews.
 */
export function useToneBasePortal(anchorRef?: React.RefObject<HTMLElement | null>) {
  const ctxContainer = React.useContext(TonePortalContext);
  const inlineCtx = React.useContext(TonePortalInlineContext);
  const probeRef = React.useRef<HTMLSpanElement | null>(null);
  const [resolved, setResolved] = React.useState<{
    container: HTMLElement | null;
    attrs: Record<string, string>;
    inlineVars: Record<string, string>;
    className: string;
  }>({ container: null, attrs: {}, inlineVars: {}, className: "" });

  useIsomorphicLayoutEffect(() => {
    const source = anchorRef?.current ?? probeRef.current;
    const sync = () => {
      const container = resolvePortalContainer(undefined, ctxContainer, source);
      const inherited = collectInheritedThemeState(source, container);
      const mergedAttrs: Record<string, string> = {
        ...inherited.scopeAttrs,
        ...inherited.attrs,
      };
      setResolved((prev) =>
        prev.container === container &&
        prev.className === inherited.scopeClassName &&
        isSameStringRecord(prev.attrs, mergedAttrs) &&
        isSameStringRecord(prev.inlineVars, inherited.inlineVars)
          ? prev
          : {
              container,
              attrs: mergedAttrs,
              inlineVars: inherited.inlineVars,
              className: inherited.scopeClassName,
            }
      );
    };
    sync();
    return subscribeToneThemeScope(source, sync);
  }, [ctxContainer, anchorRef]);

  return {
    probeRef,
    container: resolved.container,
    attrs: resolved.attrs,
    inlineVars: resolved.inlineVars,
    className: resolved.className,
    isInline: typeof document === "undefined" || inlineCtx,
  };
}

const TONE_NATIVE_BUTTON_NAMES = new Set(["ToneButton", "ToneCopyButton", "ToneStatefulButton"]);

export function resolveBaseUiButtonTrigger(node: React.ReactNode): {
  render: React.ReactElement;
  nativeButton: boolean;
  children?: React.ReactNode;
} {
  if (React.isValidElement(node)) {
    const nodeType = node.type as
      | string
      | ((...args: unknown[]) => unknown)
      | { displayName?: string; name?: string }
      | null;
    const typeName =
      typeof nodeType === "function" || (typeof nodeType === "object" && nodeType !== null)
        ? ((nodeType as { displayName?: string; name?: string }).displayName ??
          (nodeType as { name?: string }).name)
        : undefined;
    const isNativeBtn =
      nodeType === "button" || (typeName !== undefined && TONE_NATIVE_BUTTON_NAMES.has(typeName));
    return { render: node, nativeButton: isNativeBtn };
  }
  return { render: <span className="inline-flex" />, nativeButton: false, children: node };
}

/**
 * Scope-aware portal primitive: mounts into `container ?? TonePortalProvider ?? closest('[data-tn-brand]') ?? document.body`
 * (or directly onto `document.body` when `viewport` is true so full-viewport fixed overlays escape
 * ancestor `transform` / `contain` containing blocks while mirroring `[data-tn-brand]`, `[data-tn-mode]`,
 * `.dark`, and `[data-tone-*]` scope state via nested `display: contents` wrappers).
 */
export function TonePortal({
  children,
  anchorRef,
  container,
  viewport = false,
}: {
  children: React.ReactNode;
  anchorRef?: React.RefObject<HTMLElement | null>;
  container?: HTMLElement | null;
  viewport?: boolean;
}) {
  const ctxContainer = React.useContext(TonePortalContext);
  const probeRef = React.useRef<HTMLSpanElement | null>(null);
  const originProbeRef = React.useRef<HTMLSpanElement | null>(null);
  const [resolved, setResolved] = React.useState<{
    target: HTMLElement | null;
    attrs: Record<string, string>;
    inlineVars: Record<string, string>;
    scopeAttrs: Record<string, string>;
    scopeClassName: string;
  }>({ target: null, attrs: {}, inlineVars: {}, scopeAttrs: {}, scopeClassName: "" });

  useIsomorphicLayoutEffect(() => {
    const source = anchorRef?.current ?? probeRef.current;
    const sync = () => {
      const target = resolvePortalContainer(container, ctxContainer, source, viewport);
      const inherited = collectInheritedThemeState(source, target);
      setResolved((prev) =>
        prev.target === target &&
        prev.scopeClassName === inherited.scopeClassName &&
        isSameStringRecord(prev.attrs, inherited.attrs) &&
        isSameStringRecord(prev.inlineVars, inherited.inlineVars) &&
        isSameStringRecord(prev.scopeAttrs, inherited.scopeAttrs)
          ? prev
          : {
              target,
              attrs: inherited.attrs,
              inlineVars: inherited.inlineVars,
              scopeAttrs: inherited.scopeAttrs,
              scopeClassName: inherited.scopeClassName,
            }
      );
    };
    sync();
    return subscribeToneThemeScope(source, sync);
  }, [container, ctxContainer, anchorRef, viewport]);

  const hasScopeMirror =
    Object.keys(resolved.scopeAttrs).length > 0 || resolved.scopeClassName.length > 0;

  const layerNode = (
    <TonePortalOriginContext.Provider value={originProbeRef}>
      <div
        data-tone-portal-layer="true"
        {...resolved.attrs}
        style={{
          display: "contents",
          ...(resolved.inlineVars as React.CSSProperties),
        }}
      >
        <span
          ref={originProbeRef}
          data-tone-origin-probe="true"
          aria-hidden="true"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: 0,
            height: 0,
            pointerEvents: "none",
          }}
        />
        {children}
      </div>
    </TonePortalOriginContext.Provider>
  );

  return (
    <>
      <span ref={probeRef} style={{ display: "none" }} aria-hidden="true" />
      {resolved.target
        ? createPortal(
            hasScopeMirror ? (
              <div
                data-tone-portal-scope="true"
                {...resolved.scopeAttrs}
                className={resolved.scopeClassName || undefined}
                style={{ display: "contents" }}
              >
                {layerNode}
              </div>
            ) : (
              layerNode
            ),
            resolved.target
          )
        : null}
    </>
  );
}

/* --- Global Overlay / Modal Stack Arbitration & Ref-Counted Scroll Lock --- */

interface ToneStackEntry {
  id: string;
  kind: "modal" | "floating";
  onEscape?: () => void;
}

const toneOverlayStack: ToneStackEntry[] = [];
const toneStackListeners = new Set<() => void>();
let toneGlobalKeyListenerBound = false;
let toneScrollLockCount = 0;
let toneScrollLocked = false;
let toneScrollUnlockTimer: number | null = null;
let toneSavedBodyOverflow = "";
let toneSavedBodyPaddingRight = "";

function emitStackChange() {
  toneStackListeners.forEach((fn) => fn());
}

function hasOpenFloatingPopup(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(
    document.querySelector(
      '[data-tone-floating-popup="true"][data-open], [data-tone-floating-popup="true"][data-starting-style]'
    )
  );
}

function handleGlobalStackKeyDown(e: KeyboardEvent) {
  if (isImeComposing(e) || e.defaultPrevented) return;
  if (e.key !== "Escape") return;
  if (toneOverlayStack.length === 0) return;
  const top = toneOverlayStack[toneOverlayStack.length - 1];
  if (!top) return;
  // Let an open floating popup (Select, Popover, Menu, Tooltip, HoverCard) handle Escape first
  // before a parent modal dialog/sheet intercepts it in capture phase.
  if (top.kind === "modal" && hasOpenFloatingPopup()) return;
  if (top.onEscape) {
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    top.onEscape();
  }
}

function ensureGlobalStackListener() {
  if (typeof window === "undefined" || toneGlobalKeyListenerBound) return;
  window.addEventListener("keydown", handleGlobalStackKeyDown, true);
  toneGlobalKeyListenerBound = true;
}

function pushOverlayStack(entry: ToneStackEntry) {
  ensureGlobalStackListener();
  const idx = toneOverlayStack.findIndex((item) => item.id === entry.id);
  if (idx >= 0) toneOverlayStack.splice(idx, 1);
  toneOverlayStack.push(entry);
  emitStackChange();
}

function updateOverlayStackHandler(id: string, onEscape?: () => void) {
  const found = toneOverlayStack.find((item) => item.id === id);
  if (found) found.onEscape = onEscape;
}

function removeOverlayStack(id: string) {
  const idx = toneOverlayStack.findIndex((item) => item.id === id);
  if (idx >= 0) {
    toneOverlayStack.splice(idx, 1);
    emitStackChange();
  }
}

function getStackPosition(id: string): { isTop: boolean; index: number } {
  const idx = toneOverlayStack.findIndex((item) => item.id === id);
  return {
    isTop: idx >= 0 && idx === toneOverlayStack.length - 1,
    index: idx,
  };
}

function clearPendingScrollUnlock() {
  if (toneScrollUnlockTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(toneScrollUnlockTimer);
    toneScrollUnlockTimer = null;
  }
}

function acquireBodyScrollLock() {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  clearPendingScrollUnlock();
  if (!toneScrollLocked) {
    toneScrollLocked = true;
    toneSavedBodyOverflow = document.body.style.overflow;
    toneSavedBodyPaddingRight = document.body.style.paddingRight;
    const scrollbarW = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarW > 0) {
      const currentPad = Number.parseFloat(getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${currentPad + scrollbarW}px`;
    }
  }
  toneScrollLockCount += 1;
}

function finalizeBodyScrollUnlock() {
  if (typeof document === "undefined") return;
  if (toneScrollLockCount > 0 || !toneScrollLocked) return;
  toneScrollLocked = false;
  document.body.style.overflow = toneSavedBodyOverflow;
  document.body.style.paddingRight = toneSavedBodyPaddingRight;
}

function releaseBodyScrollLock(delayMs = 0) {
  if (typeof document === "undefined") return;
  toneScrollLockCount = Math.max(0, toneScrollLockCount - 1);
  if (toneScrollLockCount > 0) return;
  clearPendingScrollUnlock();
  if (delayMs > 0 && typeof window !== "undefined" && !isToneMotionReduced()) {
    toneScrollUnlockTimer = window.setTimeout(() => {
      toneScrollUnlockTimer = null;
      finalizeBodyScrollUnlock();
    }, delayMs);
    return;
  }
  finalizeBodyScrollUnlock();
}

/** Base z-indices aligned with `--tone-z-modal` (50) and `--tone-z-popover` (60). */
export const TONE_Z_MODAL_BASE = 50;
const TONE_Z_POPOVER_BASE = 60;

function resolveToneStackBaseZ(kind: "modal" | "floating"): number {
  const fallback = kind === "floating" ? TONE_Z_POPOVER_BASE : TONE_Z_MODAL_BASE;
  if (typeof window === "undefined" || typeof document === "undefined") return fallback;
  const token = kind === "floating" ? "--tone-z-popover" : "--tone-z-modal";
  const raw = window.getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Top-of-stack Escape arbitration & deterministic z-index layering across nested modals & popovers.
 * Prevents cascading closes and prevents Escape from bleeding through to host preview shells.
 */
export function useModalStack(
  open: boolean,
  onEscape?: () => void,
  kind: "modal" | "floating" = "modal"
): { id: string; isTop: boolean; zIndex: number } {
  const id = React.useId();
  const onEscapeRef = React.useRef(onEscape);
  onEscapeRef.current = onEscape;

  const [, forceTick] = React.useState(0);

  useIsomorphicLayoutEffect(() => {
    const sub = () => forceTick((n) => n + 1);
    toneStackListeners.add(sub);
    return () => {
      toneStackListeners.delete(sub);
    };
  }, []);

  const hasEscapeHandler = typeof onEscape === "function";

  useIsomorphicLayoutEffect(() => {
    if (!open) return;
    pushOverlayStack({
      id,
      kind,
      onEscape: hasEscapeHandler ? () => onEscapeRef.current?.() : undefined,
    });
    return () => {
      removeOverlayStack(id);
    };
  }, [open, id, kind, hasEscapeHandler]);

  React.useEffect(() => {
    if (open) {
      updateOverlayStackHandler(id, hasEscapeHandler ? () => onEscapeRef.current?.() : undefined);
    }
  }, [open, id, hasEscapeHandler]);

  const pos = getStackPosition(id);
  const fallbackBaseZ = kind === "floating" ? TONE_Z_POPOVER_BASE : TONE_Z_MODAL_BASE;
  const [baseZ, setBaseZ] = React.useState<number>(fallbackBaseZ);

  useIsomorphicLayoutEffect(() => {
    if (!open) {
      setBaseZ(fallbackBaseZ);
      return;
    }
    setBaseZ(resolveToneStackBaseZ(kind));
  }, [open, kind, fallbackBaseZ]);

  const zIndex = pos.index >= 0 ? baseZ + pos.index * 2 : baseZ;

  return { id, isTop: pos.isTop, zIndex };
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "textarea:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "summary",
  "audio[controls]",
  "video[controls]",
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
].join(",");

function isVisibleAndFocusable(el: HTMLElement, boundary: HTMLElement): boolean {
  if (el.getAttribute("aria-hidden") === "true") return false;
  if (el.hasAttribute("inert") || Boolean(el.closest("[inert]"))) return false;
  let current: HTMLElement | null = el;
  while (current) {
    if (current.hidden || current.hasAttribute("inert")) return false;
    const style = window.getComputedStyle(current);
    if (style.display === "none" || style.visibility === "hidden") return false;
    if (current === boundary) break;
    current = current.parentElement;
  }
  return true;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const nodes = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return nodes.filter((el) => isVisibleAndFocusable(el, container));
}

interface BackgroundInertRecord {
  count: number;
  prevInert: boolean;
  prevAriaHidden: string | null;
}

const toneBackgroundInertMap = new WeakMap<Element, BackgroundInertRecord>();
const INERT_SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEMPLATE", "LINK", "META"]);

function acquireBackgroundInert(panel: HTMLElement): () => void {
  if (typeof document === "undefined" || !document.body.contains(panel)) {
    return () => {};
  }
  let topAncestor: HTMLElement | null = panel;
  while (topAncestor && topAncestor.parentElement !== document.body) {
    topAncestor = topAncestor.parentElement;
  }
  if (!topAncestor) return () => {};

  const locked: HTMLElement[] = [];
  for (const child of Array.from(document.body.children)) {
    if (!(child instanceof HTMLElement)) continue;
    if (child === topAncestor || child.contains(panel)) continue;
    if (INERT_SKIP_TAGS.has(child.tagName)) continue;
    if (
      child.getAttribute("data-tone-portal-layer") === "true" ||
      child.hasAttribute("data-base-ui-portal")
    ) {
      continue;
    }
    const existing = toneBackgroundInertMap.get(child);
    if (existing) {
      existing.count += 1;
    } else {
      toneBackgroundInertMap.set(child, {
        count: 1,
        prevInert: child.inert,
        prevAriaHidden: child.getAttribute("aria-hidden"),
      });
      child.inert = true;
      child.setAttribute("aria-hidden", "true");
    }
    locked.push(child);
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    for (const el of locked) {
      const rec = toneBackgroundInertMap.get(el);
      if (!rec) continue;
      rec.count -= 1;
      if (rec.count <= 0) {
        toneBackgroundInertMap.delete(el);
        el.inert = rec.prevInert;
        if (rec.prevAriaHidden === null) {
          el.removeAttribute("aria-hidden");
        } else {
          el.setAttribute("aria-hidden", rec.prevAriaHidden);
        }
      }
    }
  };
}

/**
 * Unified modal accessibility kernel:
 * - Saves & restores trigger focus on close
 * - Auto-focuses inside panel without overriding explicit `autoFocus`
 * - Enforces `Tab` / `Shift+Tab` focus trap on top-of-stack dialog
 * - Ref-counted background sibling `inert` + `aria-hidden` shielding
 * - Ref-counted body scroll lock with scrollbar-width compensation
 * - Top-of-stack Escape interception via `useModalStack`
 */
export function useDialogA11y(
  open: boolean,
  panelRef: React.RefObject<HTMLElement | null>,
  onClose: () => void,
  options?: {
    lockScroll?: boolean;
    inertBackground?: boolean;
    restoreFocus?: boolean;
    closeOnEscape?: boolean;
    /** Delay (ms) before restoring body scroll so exit transitions never cause scrollbar layout jump (default `160`; `0` under reduced/instant motion). */
    unlockDelayMs?: number;
  }
): { id: string; isTop: boolean; zIndex: number } {
  const lockScroll = options?.lockScroll ?? true;
  const inertBackground = options?.inertBackground ?? lockScroll;
  const restoreFocus = options?.restoreFocus ?? true;
  const closeOnEscape = options?.closeOnEscape ?? true;
  const unlockDelayMs = options?.unlockDelayMs ?? 160;
  const stack = useModalStack(open, closeOnEscape ? onClose : undefined, "modal");
  const prevFocusRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    if (!open || typeof document === "undefined") return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;

    if (lockScroll) acquireBodyScrollLock();

    let releaseInert: (() => void) | null = null;
    if (inertBackground && panelRef.current) {
      releaseInert = acquireBackgroundInert(panelRef.current);
    }

    const rafId = window.requestAnimationFrame(() => {
      const panel = panelRef.current;
      if (!panel) return;
      if (inertBackground && !releaseInert) {
        releaseInert = acquireBackgroundInert(panel);
      }
      const active = document.activeElement;
      if (active && panel.contains(active)) return;
      const focusables = getFocusableElements(panel);
      if (focusables.length > 0) {
        focusables[0]?.focus({ preventScroll: true });
      } else {
        if (!panel.hasAttribute("tabindex")) panel.setAttribute("tabindex", "-1");
        panel.focus({ preventScroll: true });
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      releaseInert?.();
      releaseInert = null;
      if (lockScroll) releaseBodyScrollLock(unlockDelayMs);
      if (restoreFocus) {
        const prev = prevFocusRef.current;
        if (prev && prev.isConnected && typeof prev.focus === "function") {
          window.requestAnimationFrame(() => {
            prev.focus({ preventScroll: true });
          });
        }
      }
    };
  }, [open, panelRef, lockScroll, inertBackground, restoreFocus, unlockDelayMs]);

  React.useEffect(() => {
    if (!open || !stack.isTop) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = getFocusableElements(panel);
      if (focusables.length === 0) {
        e.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (!active || active === first || !panel.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (!active || active === last || !panel.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      const panel = panelRef.current;
      const target = e.target as HTMLElement | null;
      if (!panel || !target) return;
      if (panel.contains(target)) return;
      // Permit focus inside nested portals (e.g. ToneSelect / TonePopover opened inside a Dialog)
      if (target.closest('[data-tone-portal-layer="true"]')) return;
      const focusables = getFocusableElements(panel);
      if (focusables.length > 0) {
        focusables[0]?.focus({ preventScroll: true });
      } else {
        panel.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    document.addEventListener("focusin", onFocusIn, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.removeEventListener("focusin", onFocusIn, true);
    };
  }, [open, stack.isTop, panelRef]);

  return stack;
}

export interface ToneFloatingOptions {
  placement?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  offset?: number;
  matchWidth?: boolean;
  padding?: number;
}

function toFloatingPlacement(
  placement: "top" | "bottom" | "left" | "right",
  align: "start" | "center" | "end"
): FloatingPlacement {
  return align === "center" ? placement : `${placement}-${align}`;
}

function getOriginCalibration(
  floating: HTMLElement,
  originProbeRef: React.RefObject<HTMLElement | null> | null
): {
  originLeft: number;
  originTop: number;
  boundary?: { x: number; y: number; width: number; height: number };
} {
  let originLeft = 0;
  let originTop = 0;
  let boundary: { x: number; y: number; width: number; height: number } | undefined;

  const originProbe =
    originProbeRef?.current ??
    floating
      .closest<HTMLElement>("[data-tone-portal-layer]")
      ?.querySelector<HTMLElement>("[data-tone-origin-probe]") ??
    null;

  if (originProbe) {
    const or = originProbe.getBoundingClientRect();
    originLeft = or.left;
    originTop = or.top;
    if (Math.abs(originLeft) > 0.5 || Math.abs(originTop) > 0.5) {
      const host = originProbe.closest<HTMLElement>("[data-tn-brand]") ?? originProbe.parentElement;
      if (host) {
        const hr = host.getBoundingClientRect();
        const left = Math.max(0, hr.left);
        const top = Math.max(0, hr.top);
        const right = Math.min(window.innerWidth, hr.right);
        const bottom = Math.min(window.innerHeight, hr.bottom);
        boundary = {
          x: left,
          y: top,
          width: Math.max(0, right - left),
          height: Math.max(0, bottom - top),
        };
      }
    }
  }

  return { originLeft, originTop, boundary };
}

/**
 * Viewport-safe floating positioning hook powered by `@floating-ui/react` with automatic
 * flip, shift clamping, scroll/resize `autoUpdate`, and fixed-origin calibration for
 * `contain: layout paint` preview frames.
 */
export function useFloatingPosition(
  triggerRef: React.RefObject<HTMLElement | null>,
  open: boolean,
  options?: ToneFloatingOptions
): {
  floatingRef: React.RefObject<HTMLDivElement | null>;
  style: React.CSSProperties;
  actualPlacement: "top" | "bottom" | "left" | "right";
  ready: boolean;
  update: () => void;
} {
  const placement = options?.placement ?? "bottom";
  const align = options?.align ?? "start";
  const offset = options?.offset ?? 6;
  const matchWidth = options?.matchWidth ?? false;
  const padding = options?.padding ?? 8;

  const floatingRef = React.useRef<HTMLDivElement | null>(null);
  const originProbeRef = React.useContext(TonePortalOriginContext);
  const [pos, setPos] = React.useState<{
    left: number;
    top: number;
    width?: number;
    actualPlacement: "top" | "bottom" | "left" | "right";
    ready: boolean;
  }>({ left: 0, top: 0, actualPlacement: placement, ready: false });

  const update = React.useCallback(() => {
    const trigger = triggerRef.current;
    const floating = floatingRef.current;
    if (!trigger || !floating || typeof window === "undefined") return;

    const { originLeft, originTop, boundary } = getOriginCalibration(floating, originProbeRef);
    const desired = toFloatingPlacement(placement, align);
    let matchedWidth: number | undefined;

    const middleware = [
      floatingOffset(offset),
      flip({ padding, ...(boundary ? { boundary } : {}) }),
      shift({ padding, ...(boundary ? { boundary } : {}) }),
      ...(matchWidth
        ? [
            floatingSize({
              padding,
              apply({ rects }) {
                matchedWidth = Math.round(rects.reference.width * 10) / 10;
              },
            }),
          ]
        : []),
    ];

    void computePosition(trigger, floating, {
      strategy: "fixed",
      placement: desired,
      middleware,
    }).then(({ x, y, placement: resolved }) => {
      const side = resolved.split("-")[0] as "top" | "bottom" | "left" | "right";
      const nextLeft = Math.round((x - originLeft) * 10) / 10;
      const nextTop = Math.round((y - originTop) * 10) / 10;
      const nextWidth = matchWidth
        ? (matchedWidth ?? Math.round(trigger.getBoundingClientRect().width * 10) / 10)
        : undefined;

      setPos((prev) =>
        prev.ready &&
        prev.left === nextLeft &&
        prev.top === nextTop &&
        prev.width === nextWidth &&
        prev.actualPlacement === side
          ? prev
          : {
              left: nextLeft,
              top: nextTop,
              width: nextWidth,
              actualPlacement: side,
              ready: true,
            }
      );
    });
  }, [triggerRef, originProbeRef, placement, align, offset, matchWidth, padding]);

  useIsomorphicLayoutEffect(() => {
    if (!open) {
      // Preserve last measured coordinates & visibility while closing so AnimatePresence exits never clip.
      return;
    }
    const trigger = triggerRef.current;
    const floating = floatingRef.current;
    if (!trigger || !floating) {
      const rafId = window.requestAnimationFrame(update);
      return () => window.cancelAnimationFrame(rafId);
    }
    return autoUpdate(trigger, floating, update);
  }, [open, update, triggerRef]);

  const style: React.CSSProperties = {
    position: "fixed",
    left: pos.left,
    top: pos.top,
    minWidth: pos.width,
    visibility: pos.ready ? "visible" : "hidden",
  };

  return {
    floatingRef,
    style,
    actualPlacement: pos.actualPlacement,
    ready: pos.ready,
    update,
  };
}

export interface ToneVirtualElement {
  getBoundingClientRect: () => DOMRect;
  getClientRects?: () => DOMRectList | DOMRect[];
  contextElement?: Element;
}

/**
 * Floating UI virtual-element positioning helper for carets (e.g. `@mention` menus)
 * and DOM text selections (e.g. `ToneSelectionToolbar`).
 */
export function useToneVirtualFloating(
  virtualElement: ToneVirtualElement | null,
  open: boolean,
  options?: ToneFloatingOptions
): {
  floatingRef: React.RefObject<HTMLDivElement | null>;
  style: React.CSSProperties;
  actualPlacement: "top" | "bottom" | "left" | "right";
  ready: boolean;
  update: () => void;
} {
  const placement = options?.placement ?? "bottom";
  const align = options?.align ?? "start";
  const offset = options?.offset ?? 6;
  const padding = options?.padding ?? 8;

  const floatingRef = React.useRef<HTMLDivElement | null>(null);
  const originProbeRef = React.useContext(TonePortalOriginContext);
  const [pos, setPos] = React.useState<{
    left: number;
    top: number;
    actualPlacement: "top" | "bottom" | "left" | "right";
    ready: boolean;
  }>({ left: 0, top: 0, actualPlacement: placement, ready: false });

  const update = React.useCallback(() => {
    const floating = floatingRef.current;
    if (!virtualElement || !floating || typeof window === "undefined") return;

    const { originLeft, originTop, boundary } = getOriginCalibration(floating, originProbeRef);
    const desired = toFloatingPlacement(placement, align);

    void computePosition(virtualElement, floating, {
      strategy: "fixed",
      placement: desired,
      middleware: [
        floatingOffset(offset),
        flip({ padding, ...(boundary ? { boundary } : {}) }),
        shift({ padding, ...(boundary ? { boundary } : {}) }),
      ],
    }).then(({ x, y, placement: resolved }) => {
      const side = resolved.split("-")[0] as "top" | "bottom" | "left" | "right";
      const nextLeft = Math.round((x - originLeft) * 10) / 10;
      const nextTop = Math.round((y - originTop) * 10) / 10;
      setPos((prev) =>
        prev.ready &&
        prev.left === nextLeft &&
        prev.top === nextTop &&
        prev.actualPlacement === side
          ? prev
          : { left: nextLeft, top: nextTop, actualPlacement: side, ready: true }
      );
    });
  }, [virtualElement, originProbeRef, placement, align, offset, padding]);

  useIsomorphicLayoutEffect(() => {
    if (!open || !virtualElement) {
      // Preserve last measured coordinates & visibility while closing so AnimatePresence exits never clip.
      return;
    }
    const floating = floatingRef.current;
    if (!floating) {
      const rafId = window.requestAnimationFrame(update);
      return () => window.cancelAnimationFrame(rafId);
    }
    return autoUpdate(virtualElement, floating, update);
  }, [open, virtualElement, update]);

  return {
    floatingRef,
    style: {
      position: "fixed",
      left: pos.left,
      top: pos.top,
      visibility: pos.ready ? "visible" : "hidden",
    },
    actualPlacement: pos.actualPlacement,
    ready: pos.ready,
    update,
  };
}

export interface ToneHotkeyOptions {
  /** Disable all bindings when false. Defaults to `true`. */
  enabled?: boolean;
  /** Ignore keystrokes originating from input/textarea/select/contentEditable elements. Defaults to `false`. */
  ignoreEditable?: boolean;
  /** Target element or window to attach listeners to. Defaults to `window`. */
  target?: Window | HTMLElement | null;
}

function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

/**
 * Declarative cross-platform hotkey binding powered by `tinykeys` with IME-composition
 * safety and optional editable-element filtering. Supports `$mod` (`Cmd` on macOS, `Ctrl` elsewhere)
 * and chord sequences (e.g. `"g d"`).
 */
export function useToneHotkeys(bindings: KeybindingsMap, options?: ToneHotkeyOptions): void {
  const enabled = options?.enabled ?? true;
  const ignoreEditable = options?.ignoreEditable ?? false;
  const target = options?.target;
  const bindingsRef = React.useRef(bindings);
  bindingsRef.current = bindings;

  const signature = Object.keys(bindings).sort().join("|");

  React.useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const host = target ?? window;
    const wrapped: KeybindingsMap = {};
    for (const key of Object.keys(bindingsRef.current)) {
      wrapped[key] = (event: KeyboardEvent) => {
        if (event.isComposing || event.keyCode === 229) return;
        if (ignoreEditable && isEditableEventTarget(event.target)) return;
        bindingsRef.current[key]?.(event);
      };
    }
    return tinykeys(host, wrapped);
  }, [enabled, ignoreEditable, target, signature]);
}
