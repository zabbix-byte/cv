// shadcn/ui Tooltip on Radix. Short labels only; never the only way to get the information.
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../../utils/cn";

export const TooltipProvider = TooltipPrimitive.Provider;

export function Tooltip({ label, children, className, ...props }: { label: ReactNode; children: ReactNode } & ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content
          sideOffset={6}
          className={cn(
            "z-50 rounded-[2px] border border-[var(--color-rule)] bg-[var(--color-bg-raised)] px-2 py-1 text-[length:var(--primitive-size-xs)] text-[color:var(--color-ink)]",
            className,
          )}
          {...props}
        >
          {label}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}
