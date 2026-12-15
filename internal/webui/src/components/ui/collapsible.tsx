"use client";
/* @tone-ui-primitive */

import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { ChevronDown } from "lucide-react";
import { motion } from "motion/react";
import * as React from "react";
import { toneCn } from "@/lib/tone-cn";
import { TONE_ICON_STROKE } from "@/components/ui/icons";
import { TONE_SPRING_SNAPPY } from "@/lib/tone-motion";
import { useToneMotionTransition } from "@/lib/tone-runtime";

export interface ToneCollapsibleProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const ToneCollapsible = React.forwardRef<HTMLDivElement, ToneCollapsibleProps>(
  function ToneCollapsible(
    { open: controlledOpen, defaultOpen = false, onOpenChange, trigger, children, className = "" },
    ref
  ) {
    const chevronTx = useToneMotionTransition(TONE_SPRING_SNAPPY);
    const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
    const isOpen = controlledOpen ?? internalOpen;

    return (
      <BaseCollapsible.Root
        ref={ref}
        open={isOpen}
        onOpenChange={(next) => {
          if (controlledOpen === undefined) setInternalOpen(next);
          onOpenChange?.(next);
        }}
        className={toneCn(className)}
      >
        <BaseCollapsible.Trigger className="tone-focus flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--tone-radius-md)] px-2.5 py-2 text-left text-[length:var(--tone-text-caption)] font-medium text-[var(--tone-ink)] transition-colors hover:bg-[var(--tone-bg-hover)]">
          <span className="min-w-0 flex-1">{trigger}</span>
          <motion.span
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={chevronTx}
            className="inline-flex shrink-0 text-[var(--tone-ink-muted)]"
          >
            <ChevronDown size={14} strokeWidth={TONE_ICON_STROKE} absoluteStrokeWidth />
          </motion.span>
        </BaseCollapsible.Trigger>
        <BaseCollapsible.Panel className="h-[var(--collapsible-panel-height)] overflow-hidden opacity-100 transition-[height,opacity] duration-[var(--tone-dur-panel)] ease-[var(--tone-ease-drawer)] data-[ending-style]:h-0 data-[ending-style]:opacity-0 data-[starting-style]:h-0 data-[starting-style]:opacity-0">
          <div className="px-2.5 pt-1 pb-2.5">{children}</div>
        </BaseCollapsible.Panel>
      </BaseCollapsible.Root>
    );
  }
);

ToneCollapsible.displayName = "ToneCollapsible";

export const Collapsible = ToneCollapsible;
export type CollapsibleProps = ToneCollapsibleProps;
