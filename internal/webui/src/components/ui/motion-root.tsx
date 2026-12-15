"use client";
/* @tone-ui-primitive */

import { MotionConfig } from "motion/react";
import * as React from "react";
import { TONE_INSTANT_TRANSITION, TONE_REDUCED_TRANSITION } from "@/lib/tone-motion";
import { useToneMotionMode } from "@/lib/tone-runtime";

/* ==========================================================================
 * 0.1 Brand Marks, Motion Physics Engine & Silky Presence Primitives
 * ========================================================================== */

export function ToneMotionRoot({ children }: { children: React.ReactNode }) {
  const mode = useToneMotionMode();

  if (mode === "instant") {
    return (
      <MotionConfig reducedMotion="always" transition={TONE_INSTANT_TRANSITION}>
        {children}
      </MotionConfig>
    );
  }

  if (mode === "reduced") {
    return (
      <MotionConfig reducedMotion="always" transition={TONE_REDUCED_TRANSITION}>
        {children}
      </MotionConfig>
    );
  }

  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
