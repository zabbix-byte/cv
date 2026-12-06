// shadcn/ui ToggleGroup on Radix, drawn as the site's badges.
import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group";
import type { ComponentProps } from "react";
import { cn } from "../../utils/cn";

export const ToggleGroup = ToggleGroupPrimitive.Root;

export function ToggleGroupItem({ className, ...props }: ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return (
    <ToggleGroupPrimitive.Item
      className={cn(
        "badge cursor-pointer data-[state=on]:bg-[var(--badge-bg-on)] data-[state=on]:text-[color:var(--badge-ink-on)] data-[state=on]:border-[var(--badge-bg-on)]",
        className,
      )}
      {...props}
    />
  );
}
