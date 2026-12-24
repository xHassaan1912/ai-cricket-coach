import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Card({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 shadow-xl shadow-black/25 backdrop-blur-md",
        className,
      )}
      {...props}
    />
  );
}
