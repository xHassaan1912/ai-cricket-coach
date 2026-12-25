"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Dumbbell,
  Eye,
  KeyRound,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Volume2,
  Wrench,
  X,
} from "lucide-react";
import { Badge, Button, Card, ScoreRing } from "@/components/ui";
import {
  SHOT_DEFINITIONS,
  type MetricEvaluation,
  type PoseAnalysis,
} from "@/features/biomechanics";
import { cn } from "@/lib/cn";
import type { CoachLanguage, DeepCoachSections } from "@/lib/coach-schema";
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
  onSpeakText?: (text: string) => void;
  onOpenKeySettings?: () => void;
  coachLanguage?: CoachLanguage;
  onChangeCoachLanguage?: (lang: CoachLanguage) => void;
  isDeepCoachLoading?: boolean;
  deepCoachReply?: string | null;
  deepCoachSections?: DeepCoachSections | null;
  deepCoachModel?: string | null;
  deepCoachError?: string | null;
  hasApiKeyConfigured?: boolean;
}

function getBarPositions(metric: MetricEvaluation) {
  const isSmallAngle = metric.unit === "deg" && metric.targetMax <= 40;
  const maxScale = metric.unit === "deg" ? (isSmallAngle ? 45 : 180) : 3.0;
  const minScale = metric.unit === "deg" ? (isSmallAngle ? 0 : 60) : 0.4;
  const span = maxScale - minScale;
  const clampPct = (v: number) =>
    Math.max(0, Math.min(100, ((v - minScale) / span) * 100));

  return {
    targetLeft: clampPct(metric.targetMin),
    targetWidth: Math.max(4, clampPct(metric.targetMax) - clampPct(metric.targetMin)),
    markerLeft: clampPct(metric.value),
  };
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

  const bar = getBarPositions(metric);

  return (
    <div className="rounded-xl border border-slate-800/90 bg-slate-950/75 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white">{metric.label}</span>
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold tabular-nums text-slate-100">
            {formattedVal}
          </span>
          <Badge tone={tone}>Target {metric.targetLabel}</Badge>
        </div>
      </div>

      {/* Visual Target Range Bar */}
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="absolute inset-y-0 rounded-full bg-emerald-500/35 ring-1 ring-emerald-500/40"
          style={{
            left: `${bar.targetLeft}%`,
            width: `${bar.targetWidth}%`,
          }}
        />
        <div
          className={cn(
            "absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-950 shadow",
            metric.status === "good"
              ? "bg-emerald-400"
              : metric.status === "warning"
                ? "bg-amber-400"
                : "bg-rose-500",
          )}
          style={{ left: `${bar.markerLeft}%` }}
        />
      </div>

      <p className="text-xs text-slate-300">{metric.feedback}</p>
    </div>
  );
}

export function ClipReportPanel({
  report,
  onClose,
  onRequestDeepCoach,
  onSpeakText,
  onOpenKeySettings,
  coachLanguage = "en",
  onChangeCoachLanguage,
  isDeepCoachLoading = false,
  deepCoachReply,
  deepCoachSections,
  deepCoachModel,
  deepCoachError,
  hasApiKeyConfigured = false,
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
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<0.25 | 0.5 | 1>(0.5);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setSelectedIndex(safeInitialIdx);
    setIsPlaying(false);
  }, [report, safeInitialIdx]);

  useEffect(() => {
    if (!isPlaying || report.frames.length <= 1) {
      return;
    }
    const intervalMs = Math.round(180 / playbackSpeed);
    const timer = window.setInterval(() => {
      setSelectedIndex((prev) => (prev + 1) % report.frames.length);
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [isPlaying, playbackSpeed, report.frames.length]);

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
    setIsPlaying(false);
    const canvas = canvasRef.current;
    if (!canvas || !activeFrame) return;
    const shotId = activeFrame.analysis.shot;
    downloadCanvasAsPng(canvas, `cricket-coach-${shotId}-report.png`);
  };

  const handleDeepCoach = () => {
    setIsPlaying(false);
    const canvas = canvasRef.current;
    if (!canvas || !activeFrame || !onRequestDeepCoach) return;
    onRequestDeepCoach(
      canvas.toDataURL("image/jpeg", 0.85),
      activeFrame.analysis,
    );
  };

  if (!activeFrame) {
    return (
      <Card className="border-amber-500/30 bg-slate-900/95">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-white">
                No Video Frames Captured
              </h2>
              <p className="text-xs text-slate-300">
                Make sure your camera is active before recording a 5-second shot, or upload a photo/video clip.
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
  const scoreTone = !analysis.bodyVisible
    ? "amber"
    : analysis.score >= 85
      ? "emerald"
      : analysis.score >= 68
        ? "amber"
        : "rose";

  return (
    <Card className="space-y-4 border-emerald-500/35 bg-slate-900/90">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-base font-bold text-white sm:text-lg">
            Visual Correction Report — {shot.title}
          </h2>
          <Badge tone={scoreTone}>
            {analysis.bodyVisible
              ? `${analysis.score}/100 • ${analysis.statusLabel}`
              : "Partial Body Frame • Slow-Mo Ready"}
          </Badge>
          {selectedIndex === report.peakIndex && report.frames.length > 1 ? (
            <Badge tone="cyan">Auto-Selected Peak Frame</Badge>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {report.frames.length > 1 ? (
            <Button
              variant={isPlaying ? "danger" : "secondary"}
              size="sm"
              onClick={() => setIsPlaying((p) => !p)}
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              )}
              {isPlaying ? "Pause Slow-Mo" : `Watch Slow-Mo (${playbackSpeed}x)`}
            </Button>
          ) : null}
          <Button variant="primary" size="sm" onClick={handleDownload}>
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Save Fix Image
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
          <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-inner">
            <canvas
              ref={canvasRef}
              className="block max-h-[500px] w-full object-contain"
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
                Target Pose &amp; Arrows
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
            <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/75 px-3.5 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Button
                    variant={isPlaying ? "danger" : "primary"}
                    size="sm"
                    onClick={() => setIsPlaying((p) => !p)}
                  >
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isPlaying ? "Pause" : `Slow-Mo Replay (${playbackSpeed}x)`}
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setIsPlaying(false);
                      setSelectedIndex((prev) =>
                        prev <= 0 ? report.frames.length - 1 : prev - 1,
                      );
                    }}
                    aria-label="Previous frame"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setIsPlaying(false);
                      setSelectedIndex(
                        (prev) => (prev + 1) % report.frames.length,
                      );
                    }}
                    aria-label="Next frame"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>

                <div
                  className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-[11px]"
                  role="group"
                  aria-label="Replay playback speed"
                >
                  {([0.25, 0.5, 1] as const).map((speed) => (
                    <button
                      key={speed}
                      type="button"
                      onClick={() => setPlaybackSpeed(speed)}
                      className={cn(
                        "rounded-md px-2 py-0.5 font-semibold cursor-pointer transition-colors",
                        playbackSpeed === speed
                          ? "bg-emerald-500/25 text-emerald-200"
                          : "text-slate-400 hover:text-slate-200",
                      )}
                    >
                      {speed}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">
                  Shot Timeline (Frame {selectedIndex + 1} /{" "}
                  {report.frames.length})
                </span>
                {report.peakIndex >= 0 && selectedIndex !== report.peakIndex ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      setSelectedIndex(report.peakIndex);
                    }}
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
                onChange={(e) => {
                  setIsPlaying(false);
                  setSelectedIndex(Number(e.target.value));
                }}
                className="w-full accent-emerald-400 cursor-pointer"
                aria-label="Scrub captured shot frames"
              />
            </div>
          ) : null}
        </div>

        {/* Right: Score Ring, Biomechanics Breakdown & Deep AI Vision Coach */}
        <div className="space-y-3 lg:col-span-5">
          {analysis.bodyVisible ? (
            <>
              <div className="flex items-center gap-3.5 rounded-xl border border-emerald-500/25 bg-gradient-to-r from-emerald-500/12 to-cyan-500/10 p-3.5">
                <ScoreRing score={analysis.score} size={74} strokeWidth={6} label="Form" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Coach Verdict
                  </div>
                  <p className="text-xs font-medium leading-relaxed text-white sm:text-sm">
                    {analysis.primaryTip}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {analysis.metrics.map((metric) => (
                  <MetricRow key={metric.key} metric={metric} />
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                Full Body Partially Cut Off On This Frame
              </div>
              <p className="text-xs leading-relaxed text-slate-200">
                Your Slow-Mo video is still fully playable on the left! Scrub or play Slow-Mo to inspect frames where both ankles are inside the frame, or tap{" "}
                <span className="font-semibold text-cyan-300">Analyze Bat &amp; Posture</span>{" "}
                below for Gemini Vision feedback on this exact frame.
              </p>
            </div>
          )}

          {onRequestDeepCoach ? (
            <div className="space-y-3 rounded-xl border border-cyan-500/25 bg-slate-950/80 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  <span className="text-xs font-bold text-white">
                    Gemini Vision Commentary
                  </span>
                  {deepCoachModel ? (
                    <Badge tone="cyan">{deepCoachModel}</Badge>
                  ) : null}
                </div>

                {onChangeCoachLanguage ? (
                  <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => onChangeCoachLanguage("en")}
                      className={cn(
                        "rounded-md px-2 py-0.5 font-medium cursor-pointer transition-colors",
                        coachLanguage === "en"
                          ? "bg-cyan-500/25 text-cyan-200"
                          : "text-slate-400 hover:text-slate-200",
                      )}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeCoachLanguage("hinglish")}
                      className={cn(
                        "rounded-md px-2 py-0.5 font-medium cursor-pointer transition-colors",
                        coachLanguage === "hinglish"
                          ? "bg-cyan-500/25 text-cyan-200"
                          : "text-slate-400 hover:text-slate-200",
                      )}
                    >
                      Urdu / Hinglish
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isDeepCoachLoading}
                  onClick={handleDeepCoach}
                >
                  <Sparkles className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  {isDeepCoachLoading
                    ? "Analyzing with Gemini..."
                    : deepCoachReply
                      ? "Re-Analyze Frame"
                      : "Analyze Bat & Posture"}
                </Button>

                {deepCoachReply && onSpeakText ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onSpeakText(deepCoachReply)}
                  >
                    <Volume2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    Read Aloud
                  </Button>
                ) : null}

                {!hasApiKeyConfigured && onOpenKeySettings ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onOpenKeySettings}
                  >
                    <KeyRound className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                    Add Free Key
                  </Button>
                ) : null}
              </div>

              {deepCoachSections ? (
                <div className="grid gap-2 text-xs">
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-2.5">
                    <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      What&apos;s Good
                    </div>
                    <p className="mt-1 text-slate-100">{deepCoachSections.strength}</p>
                  </div>
                  <div className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-2.5">
                    <div className="flex items-center gap-1.5 font-semibold text-rose-300">
                      <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                      #1 Priority Fix
                    </div>
                    <p className="mt-1 text-slate-100">{deepCoachSections.priorityFix}</p>
                  </div>
                  <div className="rounded-lg border border-cyan-500/20 bg-cyan-500/10 p-2.5">
                    <div className="flex items-center gap-1.5 font-semibold text-cyan-300">
                      <Target className="h-3.5 w-3.5" aria-hidden="true" />
                      Bat &amp; Head Alignment
                    </div>
                    <p className="mt-1 text-slate-100">{deepCoachSections.batAndHead}</p>
                  </div>
                  <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-2.5">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                      <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" />
                      Next Practice Drill
                    </div>
                    <p className="mt-1 text-slate-100">{deepCoachSections.drill}</p>
                  </div>
                </div>
              ) : deepCoachReply ? (
                <p className="whitespace-pre-line text-xs leading-relaxed text-slate-200">
                  {deepCoachReply}
                </p>
              ) : deepCoachError ? (
                <p className="text-xs text-amber-300">{deepCoachError}</p>
              ) : (
                <p className="text-[11px] leading-relaxed text-slate-400">
                  Sends your peak shot frame + measured joint angles to Gemini Vision for structured bat-path, head-alignment, and drill coaching in English or Urdu/Hinglish.
                </p>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
