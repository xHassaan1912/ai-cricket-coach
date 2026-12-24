import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Card({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-800/80 bg-slate-900/70 p-4 shadow-xl shadow-black/30 ring-1 ring-white/[0.03] backdrop-blur-md",
        className,
      )}
      {...props}
    />
  );
}
