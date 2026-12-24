"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { Badge, Button, Card } from "@/components/ui";
import {
  SHOT_DEFINITIONS,
  type MetricEvaluation,
  type PoseAnalysis,
} from "@/features/biomechanics";
import { cn } from "@/lib/cn";
import {
  downloadCanvasAsPng,
  renderAnnotatedReportCanvas,
} from "../lib/export-report";
import type { ClipSessionResult } from "../types";

export interface ClipReportPanelProps {
  report: ClipSessionResult;
  onClose: () => void;
  onRequestDeepCoach?: (
    annotatedImageDataUrl: string,
    analysis: PoseAnalysis,
  ) => void;
  isDeepCoachLoading?: boolean;
  deepCoachReply?: string | null;
  deepCoachError?: string | null;
}

function MetricRow({ metric }: { metric: MetricEvaluation }) {
  const tone =
    metric.status === "good"
      ? "emerald"
      : metric.status === "warning"
        ? "amber"
        : "rose";

  const formattedVal =
    metric.unit === "deg"
      ? `${Math.round(metric.value)}°`
      : `${metric.value.toFixed(2)}x`;

  return (
    <div className="rounded-xl border border-slate-800/90 bg-slate-950/70 p-3 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white">{metric.label}</span>
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold tabular-nums text-slate-100">
            {formattedVal}
          </span>
          <Badge tone={tone}>Target {metric.targetLabel}</Badge>
        </div>
      </div>
      <p className="text-xs text-slate-300">{metric.feedback}</p>
    </div>
  );
}

export function ClipReportPanel({
  report,
  onClose,
  onRequestDeepCoach,
  isDeepCoachLoading = false,
  deepCoachReply,
  deepCoachError,
}: ClipReportPanelProps) {
  const safeInitialIdx =
    report.peakIndex >= 0
      ? report.peakIndex
      : report.frames.length > 0
        ? 0
        : -1;

  const [selectedIndex, setSelectedIndex] = useState<number>(safeInitialIdx);
  const [showTargetGuide, setShowTargetGuide] = useState<boolean>(true);
  const [showAngles, setShowAngles] = useState<boolean>(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeFrame =
    selectedIndex >= 0 && selectedIndex < report.frames.length
      ? report.frames[selectedIndex]
      : null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !activeFrame) return;
    void renderAnnotatedReportCanvas(canvas, activeFrame, {
      showTargetGuide,
      showAngles,
    });
  }, [activeFrame, showAngles, showTargetGuide]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas || !activeFrame) return;
    const shotId = activeFrame.analysis.shot;
    downloadCanvasAsPng(canvas, `cricket-coach-${shotId}-report.png`);
  };

  const handleDeepCoach = () => {
    const canvas = canvasRef.current;
    if (!canvas || !activeFrame || !onRequestDeepCoach) return;
    onRequestDeepCoach(
      canvas.toDataURL("image/jpeg", 0.85),
      activeFrame.analysis,
    );
  };

  if (!activeFrame || !activeFrame.analysis.bodyVisible) {
    return (
      <Card className="border-amber-500/30 bg-slate-900/95">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white">
                No Full Body Pose Detected in Clip
              </h2>
              <p className="text-xs text-slate-300">
                Make sure your entire body from head to ankles stays inside the camera guide in good lighting, then capture another 5-second shot or upload a clearer photo.
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close report">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="mt-4 flex justify-end">
          <Button variant="primary" size="md" onClick={onClose}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Try Again
          </Button>
        </div>
      </Card>
    );
  }

  const { analysis } = activeFrame;
  const shot = SHOT_DEFINITIONS[analysis.shot];
  const scoreTone =
    analysis.score >= 85
      ? "emerald"
      : analysis.score >= 68
        ? "amber"
        : "rose";

  return (
    <Card className="space-y-4 border-emerald-500/30 bg-slate-900/95">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-bold text-white sm:text-lg">
            Visual Correction Report — {shot.title}
          </h2>
          <Badge tone={scoreTone}>
            {analysis.score}/100 • {analysis.statusLabel}
          </Badge>
          {selectedIndex === report.peakIndex && report.frames.length > 1 ? (
            <Badge tone="cyan">Auto-Selected Peak Frame</Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleDownload}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download Image
          </Button>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" aria-hidden="true" />
            Close
          </Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Annotated Shot Image + Scrubber */}
        <div className="space-y-3 lg:col-span-7">
          <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
            <canvas
              ref={canvasRef}
              className="block max-h-[480px] w-full object-contain"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                Good
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                Needs Fix
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
                Target Arrows &amp; Ghost Pose
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTargetGuide((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                  showTargetGuide
                    ? "border-cyan-500/40 bg-cyan-500/15 text-cyan-200"
                    : "border-slate-700 bg-slate-900 text-slate-400",
                )}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Fix Arrows
              </button>
              <button
                type="button"
                onClick={() => setShowAngles((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                  showAngles
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                    : "border-slate-700 bg-slate-900 text-slate-400",
                )}
              >
                Angles
              </button>
            </div>
          </div>

          {report.frames.length > 1 ? (
            <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">
                  Shot Timeline Scrubber (Frame {selectedIndex + 1} /{" "}
                  {report.frames.length})
                </span>
                {report.peakIndex >= 0 && selectedIndex !== report.peakIndex ? (
                  <button
                    type="button"
                    onClick={() => setSelectedIndex(report.peakIndex)}
                    className="text-cyan-400 hover:underline cursor-pointer"
                  >
                    Jump to Peak Frame
                  </button>
                ) : null}
              </div>
              <input
                type="range"
                min={0}
                max={report.frames.length - 1}
                value={selectedIndex}
                onChange={(e) => setSelectedIndex(Number(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer"
                aria-label="Scrub captured shot frames"
              />
            </div>
          ) : null}
        </div>

        {/* Right: Biomechanics Breakdown & Deep AI Coach */}
        <div className="space-y-3 lg:col-span-5">
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Coach Summary
            </div>
            <p className="mt-1.5 text-sm font-medium text-white">
              {analysis.primaryTip}
            </p>
          </div>

          <div className="space-y-2">
            {analysis.metrics.map((metric) => (
              <MetricRow key={metric.key} metric={metric} />
            ))}
          </div>

          {onRequestDeepCoach ? (
            <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">
                  Optional Deep AI Coach (Gemini Vision)
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isDeepCoachLoading}
                  onClick={handleDeepCoach}
                >
                  <Sparkles className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  {isDeepCoachLoading ? "Analyzing..." : "Analyze Bat & Posture"}
                </Button>
              </div>
              {deepCoachReply ? (
                <p className="whitespace-pre-line text-xs leading-relaxed text-slate-200">
                  {deepCoachReply}
                </p>
              ) : deepCoachError ? (
                <p className="text-xs text-amber-300">{deepCoachError}</p>
              ) : (
                <p className="text-[11px] text-slate-400">
                  Sends this peak frame + measured joint angles to Gemini Vision for extra bat-angle and swing commentary (requires GEMINI_API_KEY in .env.local or Settings).
                </p>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
