"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  Camera,
  ExternalLink,
  Eye,
  GitCompareArrows,
  History,
  KeyRound,
  Square,
  Trash2,
  TrendingUp,
  Video,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Header } from "@/components/layout";
import { Badge, Button, Card, ScoreRing } from "@/components/ui";
import {
  SHOT_DEFINITIONS,
  selectPeakFrameIndex,
  type MetricEvaluation,
  type PoseAnalysis,
} from "@/features/biomechanics";
import {
  BeforeAfterCompare,
  ClipReportPanel,
  useClipRecorder,
  type ClipSessionResult,
  type ShotAttemptRecord,
} from "@/features/clip-report";
import { LiveCameraStage, usePoseTracker } from "@/features/pose-tracker";
import {
  DEFAULT_SESSION_CONFIG,
  IdealFormGuide,
  SessionSetupBar,
  type SessionConfig,
} from "@/features/session-setup";
import { cn } from "@/lib/cn";
import type { CoachLanguage, DeepCoachSections } from "@/lib/coach-schema";
import { requestDeepCoach } from "../api/requestDeepCoach";
import { useVoiceCoach } from "../hooks/useVoiceCoach";

const STORAGE_KEY_GEMINI = "ai_cricket_coach_gemini_key";

function getLiveBarPositions(metric: MetricEvaluation) {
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

  const bar = getLiveBarPositions(metric);

  return (
    <div className="space-y-2 rounded-xl border border-slate-800/90 bg-slate-950/75 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">
          {metric.label}
        </span>
        <Badge tone={tone}>{metric.targetLabel}</Badge>
      </div>
      <div className="flex items-baseline justify-between gap-2">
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
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="absolute inset-y-0 rounded-full bg-emerald-500/35"
          style={{
            left: `${bar.targetLeft}%`,
            width: `${bar.targetWidth}%`,
          }}
        />
        <div
          className={cn(
            "absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-slate-950",
            metric.status === "good"
              ? "bg-emerald-400"
              : metric.status === "warning"
                ? "bg-amber-400"
                : "bg-rose-500",
          )}
          style={{ left: `${bar.markerLeft}%` }}
        />
      </div>
    </div>
  );
}

export function CoachWorkspace() {
  const [config, setConfig] = useState<SessionConfig>(DEFAULT_SESSION_CONFIG);
  const [showTargetGuide, setShowTargetGuide] = useState<boolean>(true);
  const [showSwingTrail, setShowSwingTrail] = useState<boolean>(true);
  const [clipReport, setClipReport] = useState<ClipSessionResult | null>(null);
  const [history, setHistory] = useState<ShotAttemptRecord[]>([]);
  const [showCompare, setShowCompare] = useState<boolean>(false);
  const attemptCounterRef = useRef<number>(0);
  const [showKeyPanel, setShowKeyPanel] = useState<boolean>(false);
  const [geminiApiKey, setGeminiApiKey] = useState<string>("");
  const [coachLanguage, setCoachLanguage] = useState<CoachLanguage>("en");
  const [isDeepCoachLoading, setIsDeepCoachLoading] = useState<boolean>(false);
  const [deepCoachReply, setDeepCoachReply] = useState<string | null>(null);
  const [deepCoachSections, setDeepCoachSections] =
    useState<DeepCoachSections | null>(null);
  const [deepCoachModel, setDeepCoachModel] = useState<string | null>(null);
  const [deepCoachError, setDeepCoachError] = useState<string | null>(null);

  const reportSectionRef = useRef<HTMLDivElement | null>(null);
  const voice = useVoiceCoach();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_GEMINI);
      if (saved) {
        setGeminiApiKey(saved);
      }
    } catch {
      // Ignore storage access errors in private browsing modes
    }
  }, []);

  const handleSaveApiKey = (nextKey: string) => {
    setGeminiApiKey(nextKey);
    try {
      if (nextKey.trim()) {
        window.localStorage.setItem(STORAGE_KEY_GEMINI, nextKey.trim());
      } else {
        window.localStorage.removeItem(STORAGE_KEY_GEMINI);
      }
    } catch {
      // Ignore storage errors
    }
  };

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
    showSwingTrail,
    onFrameAnalyzed: handleLiveFrameAnalyzed,
  });

  const openReport = useCallback((result: ClipSessionResult, recordHistory = true) => {
    setDeepCoachReply(null);
    setDeepCoachSections(null);
    setDeepCoachModel(null);
    setDeepCoachError(null);
    setClipReport(result);

    if (recordHistory && result.peakIndex >= 0) {
      const peakFrame = result.frames[result.peakIndex];
      if (peakFrame && peakFrame.analysis.bodyVisible) {
        attemptCounterRef.current += 1;
        const entry: ShotAttemptRecord = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          attemptNumber: attemptCounterRef.current,
          shotTitle: SHOT_DEFINITIONS[peakFrame.analysis.shot].title,
          handedLabel: peakFrame.analysis.handedness === "right" ? "RH" : "LH",
          score: peakFrame.analysis.score,
          report: result,
        };
        setHistory((prev) => [entry, ...prev].slice(0, 6));
      }
    }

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
    onComplete: (result) => openReport(result, true),
  });

  const handleInstantSnapshot = () => {
    const snap = tracker.captureCurrentSnapshot();
    if (!snap) return;
    voice.speakPriority("Snapshot captured!");
    openReport(
      {
        frames: [snap],
        peakIndex: snap.analysis.bodyVisible ? 0 : -1,
        source: "live_clip",
      },
      true,
    );
  };

  const handleUploadFile = async (file: File) => {
    const frames = await tracker.analyzeUploadedFile(file);
    if (frames.length === 0) return;
    const peakIndex = selectPeakFrameIndex(
      frames,
      config.shot,
      config.handedness,
    );
    openReport(
      {
        frames,
        peakIndex,
        source: "upload",
      },
      true,
    );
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
          language: coachLanguage,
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
        setDeepCoachSections(response.sections ?? null);
        setDeepCoachModel(response.modelUsed ?? null);
      } else {
        setDeepCoachError(
          response.message ??
            "No Gemini API key configured. Tap 'AI Key' in the header to add a free key.",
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
  const bestScore =
    history.length > 0 ? Math.max(...history.map((h) => h.score)) : null;

  return (
    <div className="min-h-screen text-slate-100">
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
              variant={geminiApiKey.trim() ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setShowKeyPanel((v) => !v)}
              aria-expanded={showKeyPanel}
            >
              <KeyRound
                className={cn(
                  "h-4 w-4",
                  geminiApiKey.trim() ? "text-emerald-400" : "text-cyan-400",
                )}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">
                {geminiApiKey.trim() ? "AI Key Ready" : "AI Key"}
              </span>
            </Button>
          </>
        }
      />

      <main className="mx-auto max-w-7xl space-y-5 px-3 py-4 sm:px-6 sm:py-5">
        {showKeyPanel ? (
          <Card className="space-y-3 border-cyan-500/35 bg-slate-900/90">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-white">
                  Optional Gemini Vision API Key
                </p>
                <p className="max-w-2xl text-xs text-slate-400">
                  Saved locally in your browser so you don&apos;t re-enter it on your phone. Get a free key from Google AI Studio to unlock structured bat &amp; posture commentary in English or Urdu/Hinglish.
                </p>
              </div>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
              >
                Get Free Gemini Key
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="password"
                value={geminiApiKey}
                onChange={(e) => handleSaveApiKey(e.target.value)}
                placeholder="Paste AIza... key here"
                className="h-10 min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                aria-label="Optional Gemini API Key"
              />
              {geminiApiKey ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSaveApiKey("")}
                  aria-label="Clear saved API key"
                >
                  <Trash2 className="h-4 w-4 text-rose-400" aria-hidden="true" />
                  Clear
                </Button>
              ) : null}
              <Button
                variant="primary"
                size="sm"
                onClick={() => setShowKeyPanel(false)}
              >
                Save &amp; Close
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

            {/* Capture & Overlay Controls */}
            <Card className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2.5">
                {isRecordingBusy ? (
                  <Button
                    variant="danger"
                    size="lg"
                    className="w-full sm:w-auto"
                    onClick={recorder.cancelRecording}
                  >
                    <Square className="h-4 w-4" aria-hidden="true" />
                    Cancel Capture
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full sm:w-auto"
                    disabled={tracker.cameraStatus !== "active"}
                    onClick={recorder.startClipCapture}
                  >
                    <Video className="h-4 w-4" aria-hidden="true" />
                    Record 5s Shot &amp; Fix Image
                  </Button>
                )}

                <Button
                  variant="secondary"
                  size="lg"
                  className="w-full sm:w-auto"
                  disabled={
                    tracker.cameraStatus !== "active" || isRecordingBusy
                  }
                  onClick={handleInstantSnapshot}
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  Instant Snapshot
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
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
                  Fix Arrows: {showTargetGuide ? "On" : "Off"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowSwingTrail((v) => !v)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer transition-colors",
                    showSwingTrail
                      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                      : "border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200",
                  )}
                >
                  <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  Swing Trail: {showSwingTrail ? "On" : "Off"}
                </button>
              </div>
            </Card>
          </div>

          {/* Live Biomechanics Telemetry & Shot Checklist Column */}
          <div className="space-y-4 lg:col-span-4">
            <Card className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1">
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

                <ScoreRing
                  score={
                    tracker.liveAnalysis?.bodyVisible
                      ? tracker.liveAnalysis.score
                      : null
                  }
                  size={76}
                  strokeWidth={6}
                  label="Form"
                />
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

        {/* Session Progress History Strip */}
        {history.length > 0 ? (
          <Card className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-white">
                  Session Shot History
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {history.length >= 2 ? (
                  <Button
                    variant={showCompare ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => setShowCompare((v) => !v)}
                  >
                    <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                    {showCompare ? "Hide Compare" : "Compare Before vs After"}
                  </Button>
                ) : null}
                {bestScore !== null ? (
                  <Badge tone="emerald">
                    <TrendingUp className="h-3 w-3" aria-hidden="true" />
                    Session Best: {bestScore}/100
                  </Badge>
                ) : null}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openReport(item.report, false)}
                  className="flex flex-col items-start rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-left transition-colors hover:border-emerald-500/40 hover:bg-slate-900 cursor-pointer"
                >
                  <div className="flex w-full items-center justify-between text-[11px] text-slate-400">
                    <span>#{item.attemptNumber}</span>
                    <span>{item.handedLabel}</span>
                  </div>
                  <span className="mt-0.5 line-clamp-1 text-xs font-semibold text-white">
                    {item.shotTitle}
                  </span>
                  <span
                    className={cn(
                      "mt-1 text-sm font-bold tabular-nums",
                      item.score >= 85
                        ? "text-emerald-400"
                        : item.score >= 68
                          ? "text-amber-400"
                          : "text-rose-400",
                    )}
                  >
                    {item.score}/100
                  </span>
                </button>
              ))}
            </div>
          </Card>
        ) : null}

        {/* Side-by-Side Before vs After Comparison */}
        {showCompare && history.length >= 2 ? (
          <BeforeAfterCompare
            attempts={history}
            onClose={() => setShowCompare(false)}
          />
        ) : null}

        {/* Visual Correction Image Report Section */}
        {clipReport ? (
          <div ref={reportSectionRef} className="scroll-mt-20">
            <ClipReportPanel
              report={clipReport}
              onClose={() => setClipReport(null)}
              onRequestDeepCoach={(img, analysis) =>
                void handleRequestDeepCoach(img, analysis)
              }
              onSpeakText={voice.speakPriority}
              onOpenKeySettings={() => setShowKeyPanel(true)}
              coachLanguage={coachLanguage}
              onChangeCoachLanguage={setCoachLanguage}
              isDeepCoachLoading={isDeepCoachLoading}
              deepCoachReply={deepCoachReply}
              deepCoachSections={deepCoachSections}
              deepCoachModel={deepCoachModel}
              deepCoachError={deepCoachError}
              hasApiKeyConfigured={geminiApiKey.trim().length > 0}
            />
          </div>
        ) : null}
      </main>
    </div>
  );
}
