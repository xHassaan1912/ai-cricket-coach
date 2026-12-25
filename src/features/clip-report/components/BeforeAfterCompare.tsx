"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, GitCompareArrows, TrendingDown, TrendingUp, X } from "lucide-react";
import { Badge, Button, Card, ScoreRing } from "@/components/ui";
import type { CapturedFrame } from "@/features/biomechanics";
import { cn } from "@/lib/cn";
import { renderAnnotatedReportCanvas } from "../lib/export-report";
import type { ShotAttemptRecord } from "../types";

export interface BeforeAfterCompareProps {
  attempts: ShotAttemptRecord[];
  onClose: () => void;
}

function AnnotatedPeakCanvas({ frame }: { frame: CapturedFrame | null }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !frame) return;
    void renderAnnotatedReportCanvas(canvas, frame, {
      showTargetGuide: true,
      showAngles: true,
    });
  }, [frame]);

  if (!frame) {
    return (
      <div className="flex aspect-video items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-xs text-slate-400">
        No frame available
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
      <canvas ref={canvasRef} className="block max-h-72 w-full object-contain" />
    </div>
  );
}

function getPeakFrame(attempt: ShotAttemptRecord): CapturedFrame | null {
  const { frames, peakIndex } = attempt.report;
  if (peakIndex >= 0 && peakIndex < frames.length) {
    return frames[peakIndex];
  }
  return frames[0] ?? null;
}

export function BeforeAfterCompare({
  attempts,
  onClose,
}: BeforeAfterCompareProps) {
  // attempts is newest-first: default Before = previous attempt, After = latest attempt
  const [beforeId, setBeforeId] = useState<string>(
    attempts[1]?.id ?? attempts[0]?.id ?? "",
  );
  const [afterId, setAfterId] = useState<string>(attempts[0]?.id ?? "");

  const beforeAttempt =
    attempts.find((a) => a.id === beforeId) ?? attempts[1] ?? attempts[0];
  const afterAttempt = attempts.find((a) => a.id === afterId) ?? attempts[0];

  if (!beforeAttempt || !afterAttempt) {
    return null;
  }

  const beforeFrame = getPeakFrame(beforeAttempt);
  const afterFrame = getPeakFrame(afterAttempt);
  const scoreDelta = afterAttempt.score - beforeAttempt.score;

  const beforeMetrics = beforeFrame?.analysis.metrics ?? [];
  const afterMetrics = afterFrame?.analysis.metrics ?? [];

  return (
    <Card className="space-y-4 border-cyan-500/35 bg-slate-900/95">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <GitCompareArrows className="h-5 w-5 text-cyan-400" aria-hidden="true" />
          <h2 className="text-base font-bold text-white sm:text-lg">
            Before vs. After Comparison
          </h2>
          <Badge
            tone={
              scoreDelta > 0 ? "emerald" : scoreDelta < 0 ? "rose" : "slate"
            }
          >
            {scoreDelta > 0 ? (
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : scoreDelta < 0 ? (
              <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : null}
            {scoreDelta > 0
              ? `+${scoreDelta} pts Improvement`
              : scoreDelta < 0
                ? `${scoreDelta} pts Change`
                : "Same Score"}
          </Badge>
        </div>

        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="h-4 w-4" aria-hidden="true" />
          Close
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Before Card */}
        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Before Attempt
              </span>
              <select
                value={beforeAttempt.id}
                onChange={(e) => setBeforeId(e.target.value)}
                className="block rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-white focus:border-cyan-400 focus:outline-none"
                aria-label="Select before attempt"
              >
                {attempts.map((a) => (
                  <option key={a.id} value={a.id}>
                    Attempt #{a.attemptNumber} — {a.shotTitle} ({a.score}/100)
                  </option>
                ))}
              </select>
            </div>
            <ScoreRing score={beforeAttempt.score} size={62} strokeWidth={5} label="Before" />
          </div>
          <AnnotatedPeakCanvas frame={beforeFrame} />
        </div>

        {/* After Card */}
        <div className="space-y-3 rounded-xl border border-emerald-500/25 bg-slate-950/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                After Attempt
              </span>
              <select
                value={afterAttempt.id}
                onChange={(e) => setAfterId(e.target.value)}
                className="block rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-white focus:border-emerald-400 focus:outline-none"
                aria-label="Select after attempt"
              >
                {attempts.map((a) => (
                  <option key={a.id} value={a.id}>
                    Attempt #{a.attemptNumber} — {a.shotTitle} ({a.score}/100)
                  </option>
                ))}
              </select>
            </div>
            <ScoreRing score={afterAttempt.score} size={62} strokeWidth={5} label="After" />
          </div>
          <AnnotatedPeakCanvas frame={afterFrame} />
        </div>
      </div>

      {/* Per-Metric Delta Breakdown */}
      {beforeMetrics.length > 0 && afterMetrics.length > 0 ? (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {afterMetrics.map((afterM) => {
            const beforeM = beforeMetrics.find((m) => m.key === afterM.key);
            const fmt = (val: number, unit: "deg" | "ratio") =>
              unit === "deg" ? `${Math.round(val)}°` : `${val.toFixed(2)}x`;
            const improved =
              beforeM &&
              ((beforeM.status !== "good" && afterM.status === "good") ||
                (beforeM.status === "needs_fix" && afterM.status === "warning"));

            return (
              <div
                key={afterM.key}
                className="rounded-xl border border-slate-800 bg-slate-950/75 p-3"
              >
                <div className="text-[11px] font-semibold text-slate-400">
                  {afterM.label}
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-sm font-bold tabular-nums text-white">
                  <span className="text-slate-400">
                    {beforeM ? fmt(beforeM.value, beforeM.unit) : "--"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  <span
                    className={cn(
                      afterM.status === "good"
                        ? "text-emerald-400"
                        : afterM.status === "warning"
                          ? "text-amber-400"
                          : "text-rose-400",
                    )}
                  >
                    {fmt(afterM.value, afterM.unit)}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {improved ? (
                    <span className="font-semibold text-emerald-400">
                      Improved!
                    </span>
                  ) : (
                    <span>Target {afterM.targetLabel}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </Card>
  );
}
