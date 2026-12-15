/* @tone-ui-primitive */
import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/* ==========================================================================
 * 0. Core Infrastructure Primitives (Class Merge)
 * ========================================================================== */

const toneTwMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["2xs"] }],
    },
  },
});

/**
 * Conflict-aware Tailwind CSS v4 class merger powered by `clsx` + `tailwind-merge`.
 * Resolves display, spacing, sizing, typography (including `text-2xs`), opacity,
 * and semantic CSS variable utilities cleanly across responsive and state modifiers.
 */
export function toneCn(...inputs: ClassValue[]): string {
  return toneTwMerge(clsx(inputs));
}

/** Standard shadcn/ui alias for `toneCn`. */
export const cn = toneCn;
