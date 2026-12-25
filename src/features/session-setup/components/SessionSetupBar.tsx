"use client";

import { Target, UserCheck } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { SHOT_DEFINITIONS } from "@/features/biomechanics";
import { cn } from "@/lib/cn";
import type { Handedness, ShotType, SportId } from "@/types";
import type { SessionConfig } from "../types";

export interface SessionSetupBarProps {
  config: SessionConfig;
  onChange: (next: SessionConfig) => void;
  disabled?: boolean;
}

const SPORT_SHOTS: Record<SportId, ShotType[]> = {
  cricket: ["stance", "cover_drive", "pull_shot"],
  badminton: ["badminton_smash"],
};

export function SessionSetupBar({
  config,
  onChange,
  disabled = false,
}: SessionSetupBarProps) {
  const isBadminton = config.sport === "badminton";
  const activeShots = SPORT_SHOTS[config.sport];

  const handednessOptions: Array<{
    value: Handedness;
    label: string;
    leadSide: string;
  }> = isBadminton
    ? [
        {
          value: "right",
          label: "Right-Handed",
          leadSide: "Racket: Right arm • Lead: Left leg",
        },
        {
          value: "left",
          label: "Left-Handed",
          leadSide: "Racket: Left arm • Lead: Right leg",
        },
      ]
    : [
        {
          value: "right",
          label: "Right-Handed",
          leadSide: "Lead: Left leg & elbow",
        },
        {
          value: "left",
          label: "Left-Handed",
          leadSide: "Lead: Right leg & elbow",
        },
      ];

  const handleSelectSport = (sport: SportId) => {
    if (sport === config.sport) return;
    if (sport === "badminton") {
      onChange({
        ...config,
        sport: "badminton",
        role: "player",
        shot: "badminton_smash",
      });
    } else {
      onChange({
        ...config,
        sport: "cricket",
        role: "batsman",
        shot: "cover_drive",
      });
    }
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Sport Selection">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Sport
          </span>

          <button
            type="button"
            disabled={disabled}
            role="radio"
            aria-checked={config.sport === "cricket"}
            onClick={() => handleSelectSport("cricket")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50",
              config.sport === "cricket"
                ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-200 shadow-sm shadow-emerald-500/15"
                : "border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-600 hover:text-white",
            )}
          >
            Cricket
          </button>

          <button
            type="button"
            disabled={disabled}
            role="radio"
            aria-checked={config.sport === "badminton"}
            onClick={() => handleSelectSport("badminton")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50",
              config.sport === "badminton"
                ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-200 shadow-sm shadow-cyan-500/15"
                : "border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-600 hover:text-white",
            )}
          >
            Badminton
            <span className="rounded bg-cyan-500/25 px-1.5 py-0.2 text-[10px] font-bold text-cyan-200">
              NEW
            </span>
          </button>

          <Badge tone="slate" className="opacity-55">
            Bowling • Soon
          </Badge>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-300">
          <UserCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <span className="font-medium">
            Role: {isBadminton ? "Badminton Player" : "Batsman"}
          </span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-2 lg:col-span-5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            1. {isBadminton ? "Playing Handedness" : "Batting Handedness"}
          </label>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Handedness">
            {handednessOptions.map((opt) => {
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
            2. Focus Shot / Pose
          </label>
          <div
            className={cn(
              "grid grid-cols-1 gap-2",
              activeShots.length > 1 ? "sm:grid-cols-3" : "sm:grid-cols-1",
            )}
            role="radiogroup"
            aria-label="Shot Selection"
          >
            {activeShots.map((shotId) => {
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
