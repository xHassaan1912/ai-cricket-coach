import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type BadgeTone = "emerald" | "amber" | "rose" | "cyan" | "slate";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

const toneStyles: Record<BadgeTone, string> = {
  emerald: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  amber: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  rose: "border-rose-500/30 bg-rose-500/15 text-rose-300",
  cyan: "border-cyan-500/30 bg-cyan-500/15 text-cyan-300",
  slate: "border-slate-700 bg-slate-800/80 text-slate-300",
};

export function Badge({
  tone = "slate",
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        toneStyles[tone],
        className,
      )}
      {...props}
    />
  );
}
