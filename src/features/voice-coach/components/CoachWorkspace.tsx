"use client";

import { useCallback, useRef, useState } from "react";
import {
  Camera,
  Eye,
  KeyRound,
  Square,
  Video,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Header } from "@/components/layout";
import { Badge, Button, Card } from "@/components/ui";
import {
  selectPeakFrameIndex,
  type MetricEvaluation,
  type PoseAnalysis,
} from "@/features/biomechanics";
import {
  ClipReportPanel,
  useClipRecorder,
  type ClipSessionResult,
} from "@/features/clip-report";
import { LiveCameraStage, usePoseTracker } from "@/features/pose-tracker";
import {
  DEFAULT_SESSION_CONFIG,
  IdealFormGuide,
  SessionSetupBar,
  type SessionConfig,
} from "@/features/session-setup";
import { cn } from "@/lib/cn";
import { requestDeepCoach } from "../api/requestDeepCoach";
import { useVoiceCoach } from "../hooks/useVoiceCoach";

function LiveMetricTile({ metric }: { metric: MetricEvaluation }) {
  const tone =
    metric.status === "good"
      ? "emerald"
      : metric.status === "warning"
        ? "amber"
        : "rose";

  const valueText =
    metric.unit === "deg"
      ? `${Math.round(metric.value)}°`
      : `${metric.value.toFixed(2)}x`;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">
          {metric.label}
        </span>
        <Badge tone={tone}>{metric.targetLabel}</Badge>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <span className="text-xl font-bold tabular-nums text-white">
          {valueText}
        </span>
        <span
          className={cn(
            "text-[11px] font-semibold uppercase tracking-wide",
            metric.status === "good"
              ? "text-emerald-400"
              : metric.status === "warning"
                ? "text-amber-400"
                : "text-rose-400",
          )}
        >
          {metric.status === "good"
            ? "On Target"
            : metric.status === "warning"
              ? "Close"
              : "Adjust"}
        </span>
      </div>
    </div>
  );
}

export function CoachWorkspace() {
  const [config, setConfig] = useState<SessionConfig>(DEFAULT_SESSION_CONFIG);
  const [showTargetGuide, setShowTargetGuide] = useState<boolean>(true);
  const [clipReport, setClipReport] = useState<ClipSessionResult | null>(null);
  const [showKeyPanel, setShowKeyPanel] = useState<boolean>(false);
  const [geminiApiKey, setGeminiApiKey] = useState<string>("");
  const [isDeepCoachLoading, setIsDeepCoachLoading] = useState<boolean>(false);
  const [deepCoachReply, setDeepCoachReply] = useState<string | null>(null);
  const [deepCoachError, setDeepCoachError] = useState<string | null>(null);

  const reportSectionRef = useRef<HTMLDivElement | null>(null);
  const voice = useVoiceCoach();

  const handleLiveFrameAnalyzed = useCallback(
    (_landmarks: unknown, analysis: PoseAnalysis) => {
      if (analysis.bodyVisible) {
        voice.speakLiveCue(analysis.voiceCue);
      }
    },
    [voice],
  );

  const tracker = usePoseTracker({
    config,
    showTargetGuide,
    onFrameAnalyzed: handleLiveFrameAnalyzed,
  });

  const openReport = useCallback((result: ClipSessionResult) => {
    setDeepCoachReply(null);
    setDeepCoachError(null);
    setClipReport(result);
    window.setTimeout(() => {
      reportSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
  }, []);

  const recorder = useClipRecorder({
    config,
    captureSnapshot: tracker.captureCurrentSnapshot,
    onCountdownCue: voice.speakPriority,
    onComplete: openReport,
  });

  const handleInstantSnapshot = () => {
    const snap = tracker.captureCurrentSnapshot();
    if (!snap) return;
    voice.speakPriority("Snapshot captured!");
    openReport({
      frames: [snap],
      peakIndex: snap.analysis.bodyVisible ? 0 : -1,
      source: "live_clip",
    });
  };

  const handleUploadFile = async (file: File) => {
    const frames = await tracker.analyzeUploadedFile(file);
    if (frames.length === 0) return;
    const peakIndex = selectPeakFrameIndex(
      frames,
      config.shot,
      config.handedness,
    );
    openReport({
      frames,
      peakIndex,
      source: "upload",
    });
  };

  const handleRequestDeepCoach = async (
    annotatedImageDataUrl: string,
    analysis: PoseAnalysis,
  ) => {
    setIsDeepCoachLoading(true);
    setDeepCoachError(null);
    try {
      const response = await requestDeepCoach(
        {
          imageDataUrl: annotatedImageDataUrl,
          shot: analysis.shot,
          handedness: analysis.handedness,
          score: analysis.score,
          metrics: analysis.metrics.map((m) => ({
            label: m.label,
            value: m.value,
            unit: m.unit,
            targetLabel: m.targetLabel,
            status: m.status,
          })),
        },
        geminiApiKey,
      );
      if (response.feedback) {
        setDeepCoachReply(response.feedback);
      } else {
        setDeepCoachError(
          response.message ??
            "No Gemini API key configured. Add one in AI Key settings or .env.local.",
        );
      }
    } catch (err) {
      setDeepCoachError(
        err instanceof Error ? err.message : "Could not reach Deep AI Coach.",
      );
    } finally {
      setIsDeepCoachLoading(false);
    }
  };

  const isRecordingBusy = recorder.phase !== "idle";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Header
        rightSlot={
          <>
            <Button
              variant={voice.enabled ? "secondary" : "ghost"}
              size="sm"
              disabled={!voice.supported}
              onClick={() => voice.setEnabled((v) => !v)}
              title={
                voice.supported
                  ? "Toggle live Voice Coach"
                  : "Web Speech API unavailable in this browser"
              }
            >
              {voice.enabled ? (
                <Volume2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                Voice {voice.enabled ? "On" : "Muted"}
              </span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowKeyPanel((v) => !v)}
              aria-expanded={showKeyPanel}
            >
              <KeyRound className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              <span className="hidden sm:inline">AI Key</span>
            </Button>
          </>
        }
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6">
        {showKeyPanel ? (
          <Card className="flex flex-col gap-3 border-cyan-500/30 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-white">
                Optional Gemini API Key (for Deep Bat &amp; Posture Commentary)
              </p>
              <p className="text-[11px] text-slate-400">
                Kept in memory for this tab only. Leave blank to run 100% locally with MediaPipe Pose + Biomechanics + Voice Coach.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="password"
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="AIza... (optional)"
                className="h-9 w-56 rounded-lg border border-slate-700 bg-slate-950 px-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                aria-label="Optional Gemini API Key"
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowKeyPanel(false)}
              >
                Done
              </Button>
            </div>
          </Card>
        ) : null}

        <SessionSetupBar
          config={config}
          onChange={setConfig}
          disabled={isRecordingBusy}
        />

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Primary Camera & Action Column */}
          <div className="space-y-4 lg:col-span-8">
            <LiveCameraStage
              config={config}
              videoRef={tracker.videoRef}
              canvasRef={tracker.canvasRef}
              cameraStatus={tracker.cameraStatus}
              modelStatus={tracker.modelStatus}
              errorMessage={tracker.errorMessage}
              mirrored={tracker.mirrored}
              liveAnalysis={tracker.liveAnalysis}
              isAnalyzingUpload={tracker.isAnalyzingUpload}
              countdownSeconds={recorder.countdownSeconds}
              recordingProgress={recorder.recordingProgress}
              onStartCamera={() => void tracker.startCamera()}
              onStopCamera={() => {
                recorder.cancelRecording();
                tracker.stopCamera();
              }}
              onToggleFacing={tracker.toggleFacingMode}
              onToggleMirror={() => tracker.setMirrored((m) => !m)}
              onUploadFile={(file) => void handleUploadFile(file)}
            />

            {/* Capture Action Bar */}
            <Card className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {isRecordingBusy ? (
                  <Button
                    variant="danger"
                    size="lg"
                    onClick={recorder.cancelRecording}
                  >
                    <Square className="h-4 w-4" aria-hidden="true" />
                    Cancel Capture
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    disabled={tracker.cameraStatus !== "active"}
                    onClick={recorder.startClipCapture}
                  >
                    <Video className="h-4 w-4" aria-hidden="true" />
                    Record 5s Shot &amp; Visual Fix Image
                  </Button>
                )}

                <Button
                  variant="secondary"
                  size="lg"
                  disabled={
                    tracker.cameraStatus !== "active" || isRecordingBusy
                  }
                  onClick={handleInstantSnapshot}
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  Instant Snapshot
                </Button>
              </div>

              <button
                type="button"
                onClick={() => setShowTargetGuide((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer transition-colors",
                  showTargetGuide
                    ? "border-cyan-500/40 bg-cyan-500/15 text-cyan-200"
                    : "border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200",
                )}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Live Fix Arrows: {showTargetGuide ? "On" : "Off"}
              </button>
            </Card>
          </div>

          {/* Live Biomechanics Telemetry & Shot Checklist Column */}
          <div className="space-y-4 lg:col-span-4">
            <Card className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-white">
                  Live Biomechanics
                </h2>
                <Badge
                  tone={
                    !tracker.liveAnalysis || !tracker.liveAnalysis.bodyVisible
                      ? "slate"
                      : tracker.liveAnalysis.score >= 85
                        ? "emerald"
                        : tracker.liveAnalysis.score >= 68
                          ? "amber"
                          : "rose"
                  }
                >
                  {tracker.liveAnalysis?.statusLabel ?? "Waiting"}
                </Badge>
              </div>

              {tracker.liveAnalysis && tracker.liveAnalysis.bodyVisible ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  {tracker.liveAnalysis.metrics.map((metric) => (
                    <LiveMetricTile key={metric.key} metric={metric} />
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-800 bg-slate-950/60 p-4 text-center text-xs text-slate-400">
                  Start your camera or upload a photo/video to see real-time
                  front knee, lead elbow, head level, and stance width metrics.
                </div>
              )}
            </Card>

            <IdealFormGuide config={config} />
          </div>
        </div>

        {/* Visual Correction Image Report Section */}
        {clipReport ? (
          <div ref={reportSectionRef} className="scroll-mt-20">
            <ClipReportPanel
              report={clipReport}
              onClose={() => setClipReport(null)}
              onRequestDeepCoach={(img, analysis) =>
                void handleRequestDeepCoach(img, analysis)
              }
              isDeepCoachLoading={isDeepCoachLoading}
              deepCoachReply={deepCoachReply}
              deepCoachError={deepCoachError}
            />
          </div>
        ) : null}
      </main>
    </div>
  );
}
