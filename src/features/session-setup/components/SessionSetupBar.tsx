"use client";

import { Target, UserCheck } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { SHOT_DEFINITIONS } from "@/features/biomechanics";
import { cn } from "@/lib/cn";
import type { Handedness, ShotType } from "@/types";
import type { SessionConfig } from "../types";

export interface SessionSetupBarProps {
  config: SessionConfig;
  onChange: (next: SessionConfig) => void;
  disabled?: boolean;
}

const SHOT_ORDER: ShotType[] = ["stance", "cover_drive", "pull_shot"];

const HANDEDNESS_OPTIONS: Array<{ value: Handedness; label: string; leadSide: string }> = [
  { value: "right", label: "Right-Handed", leadSide: "Lead: Left leg & elbow" },
  { value: "left", label: "Left-Handed", leadSide: "Lead: Right leg & elbow" },
];

export function SessionSetupBar({
  config,
  onChange,
  disabled = false,
}: SessionSetupBarProps) {
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Sport
          </span>
          <Badge tone="emerald">Cricket • Active</Badge>
          <Badge tone="slate" className="opacity-60">
            Badminton • Soon
          </Badge>
          <Badge tone="slate" className="opacity-60">
            Bowling • Soon
          </Badge>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-300">
          <UserCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <span className="font-medium">Role: Batsman</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            1. Batting Handedness
          </label>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Batting Handedness">
            {HANDEDNESS_OPTIONS.map((opt) => {
              const active = config.handedness === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={disabled}
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChange({ ...config, handedness: opt.value })}
                  className={cn(
                    "flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-all cursor-pointer disabled:opacity-50",
                    active
                      ? "border-emerald-500 bg-emerald-500/15 text-white shadow-sm shadow-emerald-500/15"
                      : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:bg-slate-800/60",
                  )}
                >
                  <span className="text-sm font-semibold">{opt.label}</span>
                  <span className="text-[11px] text-slate-400">{opt.leadSide}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 lg:col-span-7">
          <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Target className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            2. Focus Shot / Stance
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Shot Selection">
            {SHOT_ORDER.map((shotId) => {
              const shotDef = SHOT_DEFINITIONS[shotId];
              const active = config.shot === shotId;
              return (
                <button
                  key={shotId}
                  type="button"
                  disabled={disabled}
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChange({ ...config, shot: shotId })}
                  className={cn(
                    "flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-all cursor-pointer disabled:opacity-50",
                    active
                      ? "border-cyan-400 bg-cyan-500/15 text-white shadow-sm shadow-cyan-500/15"
                      : "border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:bg-slate-800/60",
                  )}
                >
                  <span className="text-sm font-semibold">{shotDef.title}</span>
                  <span className="line-clamp-1 text-[11px] text-slate-400">
                    {shotDef.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}
