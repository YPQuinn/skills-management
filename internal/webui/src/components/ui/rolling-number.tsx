"use client";
/* @tone-ui-primitive */

import NumberFlow, { type Format as NumberFlowFormat } from "@number-flow/react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { formatToneNumber, type ToneLocale } from "@/lib/tone-format";
import { TONE_DURATIONS } from "@/lib/tone-motion";
import { useToneLocale, useToneMotionMode } from "@/lib/tone-runtime";

export interface ToneRollingNumberProps {
  value: number | string;
  prefix?: string;
  suffix?: string;
  prefixClassName?: string;
  suffixClassName?: string;
  decimals?: number;
  asciiMinus?: boolean;
  locale?: ToneLocale;
  compact?: boolean;
  currency?: string;
  percent?: boolean;
  signDisplay?: "auto" | "always" | "exceptZero" | "never";
  /** Direction of digit enter/exit motion: "auto" derives from value delta, or force 1 (up) / -1 (down) / 0 (neutral). */
  trend?: "auto" | 1 | -1 | 0;
  /** @deprecated Kept for backwards compatibility; per-digit timing is managed by NumberFlow. */
  stagger?: boolean;
  fallback?: string;
  className?: string;
}

const NUMERIC_STRING_RE =
  /^\s*([+\-\u2212])?([^\d+\-\u2212]*?)([+\-\u2212])?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?([^\d]*)\s*$/;

const ROLL_TRANSFORM_TIMING = {
  duration: Math.round(TONE_DURATIONS.roll * 1000),
  easing: "cubic-bezier(0.23, 1, 0.32, 1)",
} as const;

const ROLL_SPIN_TIMING = {
  duration: Math.round(TONE_DURATIONS.roll * 1000),
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
} as const;

const ROLL_OPACITY_TIMING = {
  duration: Math.round(TONE_DURATIONS.panel * 1000),
  easing: "ease-out",
} as const;

const INSTANT_FLOW_TIMING = { duration: 0 } as const;

interface ParsedNumericString {
  sign: "" | "+" | "-";
  prefix: string;
  absValue: number;
  decimals: number;
  useGrouping: boolean;
  suffix: string;
}

function parseToneNumericString(raw: string): ParsedNumericString | null {
  const match = NUMERIC_STRING_RE.exec(raw);
  if (!match) return null;
  const [, outerSign, rawPrefix = "", innerSign, intPart = "", fracPart, rawSuffix = ""] = match;
  if (outerSign && innerSign) return null;
  // Preserve zero-padded tokens (e.g. "04", "007") as static strings instead of stripping leading zeros.
  const plainInt = intPart.replace(/,/g, "");
  if (plainInt.length > 1 && plainInt.startsWith("0")) return null;
  const parsed = Number(fracPart ? `${plainInt}.${fracPart}` : plainInt);
  if (!Number.isFinite(parsed) || parsed > Number.MAX_SAFE_INTEGER) return null;
  const rawSign = outerSign || innerSign || "";
  const sign: "" | "+" | "-" =
    rawSign === "+" ? "+" : rawSign === "-" || rawSign === "\u2212" ? "-" : "";
  return {
    sign,
    prefix: rawPrefix,
    absValue: parsed,
    decimals: fracPart ? fracPart.length : 0,
    useGrouping: intPart.includes(","),
    suffix: rawSuffix,
  };
}

/**
 * Animated rolling number powered by `@number-flow/react` with unified `formatToneNumber`
 * locale/compact/currency/percent support, formatted numeric string parsing (`$48,290`, `+14.2%`,
 * `82%`, `−3.4 ms`), typographic minus `−` (`\u2212`), three-state motion parity, and tabular-nums alignment.
 */
export function ToneRollingNumber({
  value,
  prefix = "",
  suffix = "",
  prefixClassName = "",
  suffixClassName = "",
  decimals,
  asciiMinus = false,
  locale: localeProp,
  compact = false,
  currency,
  percent = false,
  signDisplay = "auto",
  trend = "auto",
  fallback = "—",
  className = "",
}: ToneRollingNumberProps) {
  const motionMode = useToneMotionMode();
  const isAnimated = motionMode === "normal";
  const locale = useToneLocale(localeProp);

  const formatted = React.useMemo(() => {
    const rawNumeric =
      typeof value === "string"
        ? value
        : formatToneNumber(value, {
            locale,
            compact,
            decimals,
            currency,
            percent,
            asciiMinus,
            signDisplay,
            fallback,
          });
    if (rawNumeric.startsWith("-") || rawNumeric.startsWith("\u2212")) {
      const sign = asciiMinus ? "-" : "\u2212";
      return `${sign}${prefix}${rawNumeric.slice(1)}${suffix}`;
    }
    if (rawNumeric.startsWith("+")) {
      return `+${prefix}${rawNumeric.slice(1)}${suffix}`;
    }
    return `${prefix}${rawNumeric}${suffix}`;
  }, [
    value,
    prefix,
    suffix,
    decimals,
    asciiMinus,
    locale,
    compact,
    currency,
    percent,
    signDisplay,
    fallback,
  ]);

  const flowConfig = React.useMemo(() => {
    const locales = locale === "zh" ? "zh-CN" : "en-US";

    if (typeof value === "number" && Number.isFinite(value)) {
      const isNegative = value < 0;
      const isPositive = value > 0;
      const signStr =
        signDisplay === "never"
          ? ""
          : isNegative
            ? asciiMinus
              ? "-"
              : "\u2212"
            : signDisplay === "always" || (signDisplay === "exceptZero" && isPositive)
              ? "+"
              : "";

      const fmt: NumberFlowFormat = {};
      if (currency) {
        fmt.style = "currency";
        fmt.currency = currency;
      } else if (percent) {
        fmt.style = "percent";
      }
      if (compact) {
        fmt.notation = "compact";
        fmt.compactDisplay = "short";
      }
      if (decimals !== undefined) {
        fmt.minimumFractionDigits = decimals;
        fmt.maximumFractionDigits = decimals;
      }

      return {
        absValue: Math.abs(value),
        signStr,
        resolvedPrefix: prefix,
        resolvedSuffix: suffix,
        format: fmt,
        locales,
      };
    }

    if (typeof value === "string") {
      const parsed = parseToneNumericString(value);
      if (!parsed) return null;
      const signStr =
        signDisplay === "never"
          ? ""
          : parsed.sign === "-"
            ? asciiMinus
              ? "-"
              : "\u2212"
            : parsed.sign === "+" ||
                signDisplay === "always" ||
                (signDisplay === "exceptZero" && parsed.absValue > 0)
              ? "+"
              : "";

      const fracDigits = decimals ?? parsed.decimals;
      const fmt: NumberFlowFormat = {
        useGrouping: parsed.useGrouping,
        minimumFractionDigits: fracDigits,
        maximumFractionDigits: fracDigits,
      };

      return {
        absValue: parsed.absValue,
        signStr,
        resolvedPrefix: `${prefix}${parsed.prefix}`,
        resolvedSuffix: `${parsed.suffix}${suffix}`,
        format: fmt,
        locales,
      };
    }

    return null;
  }, [
    value,
    prefix,
    suffix,
    signDisplay,
    asciiMinus,
    currency,
    percent,
    compact,
    decimals,
    locale,
  ]);

  if (!flowConfig) {
    return (
      <span className={toneCn("tone-tabular inline-flex items-baseline", className)}>
        {formatted}
      </span>
    );
  }

  return (
    <span className={toneCn("tone-tabular inline-flex items-baseline", className)}>
      <span className="sr-only">{formatted}</span>
      {flowConfig.signStr && (
        <span aria-hidden="true" className="inline-block">
          {flowConfig.signStr}
        </span>
      )}
      {flowConfig.resolvedPrefix && (
        <span aria-hidden="true" className={toneCn("inline-block whitespace-pre", prefixClassName)}>
          {flowConfig.resolvedPrefix}
        </span>
      )}
      <NumberFlow
        value={flowConfig.absValue}
        locales={flowConfig.locales}
        format={flowConfig.format}
        trend={trend === "auto" ? undefined : trend}
        transformTiming={isAnimated ? ROLL_TRANSFORM_TIMING : INSTANT_FLOW_TIMING}
        spinTiming={isAnimated ? ROLL_SPIN_TIMING : INSTANT_FLOW_TIMING}
        opacityTiming={isAnimated ? ROLL_OPACITY_TIMING : INSTANT_FLOW_TIMING}
        animated={isAnimated}
        respectMotionPreference
        aria-hidden="true"
      />
      {flowConfig.resolvedSuffix && (
        <span aria-hidden="true" className={toneCn("inline-block whitespace-pre", suffixClassName)}>
          {flowConfig.resolvedSuffix}
        </span>
      )}
    </span>
  );
}

export const RollingNumber = ToneRollingNumber;
