"use client";

import { useRef, type ChangeEvent, type RefObject } from "react";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  FlipHorizontal2,
  Loader2,
  RefreshCw,
  Upload,
} from "lucide-react";
import { Badge, Button, Card } from "@/components/ui";
import { SHOT_DEFINITIONS, type PoseAnalysis } from "@/features/biomechanics";
import type { SessionConfig } from "@/features/session-setup";
import { cn } from "@/lib/cn";
import type { CameraStatus, TrackerModelStatus } from "../types";

export interface LiveCameraStageProps {
  config: SessionConfig;
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  cameraStatus: CameraStatus;
  modelStatus: TrackerModelStatus;
  errorMessage: string | null;
  mirrored: boolean;
  liveAnalysis: PoseAnalysis | null;
  isAnalyzingUpload: boolean;
  countdownSeconds: number | null;
  recordingProgress: number | null;
  onStartCamera: () => void;
  onStopCamera: () => void;
  onToggleFacing: () => void;
  onToggleMirror: () => void;
  onUploadFile: (file: File) => void;
}

export function LiveCameraStage({
  config,
  videoRef,
  canvasRef,
  cameraStatus,
  modelStatus,
  errorMessage,
  mirrored,
  liveAnalysis,
  isAnalyzingUpload,
  countdownSeconds,
  recordingProgress,
  onStartCamera,
  onStopCamera,
  onToggleFacing,
  onToggleMirror,
  onUploadFile,
}: LiveCameraStageProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const shot = SHOT_DEFINITIONS[config.shot];

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
    }
    e.target.value = "";
  };

  const scoreTone =
    !liveAnalysis || !liveAnalysis.bodyVisible
      ? "slate"
      : liveAnalysis.score >= 85
        ? "emerald"
        : liveAnalysis.score >= 68
          ? "amber"
          : "rose";

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-2.5 w-2.5 rounded-full",
              cameraStatus === "active"
                ? "animate-pulse bg-emerald-400"
                : "bg-slate-600",
            )}
          />
          <span className="text-sm font-semibold text-white">
            Live Camera &amp; Pose Scanner
          </span>
          <Badge tone="cyan">{shot.title}</Badge>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={handleFileChange}
            aria-label="Upload batting photo or video"
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={isAnalyzingUpload}
            onClick={() => fileInputRef.current?.click()}
          >
            {isAnalyzingUpload ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Upload Photo / Video
          </Button>

          {cameraStatus === "active" ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggleMirror}
                aria-label="Mirror video horizontally"
                title="Mirror video"
              >
                <FlipHorizontal2 className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggleFacing}
                aria-label="Switch front or rear camera"
                title="Flip camera"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button variant="secondary" size="sm" onClick={onStopCamera}>
                <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
                Stop
              </Button>
            </>
          ) : (
            <Button
              variant="primary"
              size="sm"
              disabled={cameraStatus === "starting"}
              onClick={onStartCamera}
            >
              {cameraStatus === "starting" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Start Camera
            </Button>
          )}
        </div>
      </div>

      {/* Camera Viewport */}
      <div className="relative aspect-video w-full bg-slate-950">
        <video
          ref={videoRef}
          playsInline
          muted
          className={cn(
            "h-full w-full object-contain",
            mirrored && "-scale-x-100",
            cameraStatus !== "active" && "opacity-0",
          )}
        />
        <canvas
          ref={canvasRef}
          className={cn(
            "pointer-events-none absolute inset-0 h-full w-full object-contain",
            cameraStatus !== "active" && "hidden",
          )}
        />

        {/* Top-Left Live Score HUD */}
        {cameraStatus === "active" && liveAnalysis ? (
          <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
            <div className="rounded-xl border border-slate-700/80 bg-slate-950/85 px-3 py-1.5 backdrop-blur-md">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Form Score
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-2xl font-bold tabular-nums text-white">
                  {liveAnalysis.bodyVisible ? liveAnalysis.score : "--"}
                </span>
                <span className="text-xs text-slate-400">/100</span>
              </div>
            </div>
            <Badge tone={scoreTone} className="bg-slate-950/85 backdrop-blur-md">
              {liveAnalysis.statusLabel}
            </Badge>
          </div>
        ) : null}

        {/* 3-2-1 Countdown Overlay */}
        {countdownSeconds !== null ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/55 backdrop-blur-xs">
            <span className="text-xs font-semibold uppercase tracking-widest text-cyan-300">
              Get Into Batting Stance
            </span>
            <span className="mt-2 text-7xl font-black tabular-nums text-white drop-shadow-lg">
              {countdownSeconds}
            </span>
          </div>
        ) : null}

        {/* Active 5-Second Recording Indicator */}
        {recordingProgress !== null ? (
          <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-950/85 px-3 py-1.5 backdrop-blur-md">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
            <span className="text-xs font-bold tracking-wide text-rose-100">
              RECORDING SHOT • {Math.round(recordingProgress * 100)}%
            </span>
          </div>
        ) : null}

        {/* Live Bottom Coaching Banner */}
        {cameraStatus === "active" && liveAnalysis && countdownSeconds === null ? (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-xl border border-slate-800/90 bg-slate-950/85 px-3.5 py-2.5 backdrop-blur-md">
            <p className="text-xs font-medium text-slate-100 sm:text-sm">
              {liveAnalysis.primaryTip}
            </p>
          </div>
        ) : null}

        {/* Idle / Starting / Error States */}
        {cameraStatus !== "active" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
            {cameraStatus === "starting" || modelStatus === "loading" || isAnalyzingUpload ? (
              <>
                <Loader2 className="h-10 w-10 animate-spin text-emerald-400" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-white">
                    {isAnalyzingUpload
                      ? "Scanning uploaded shot with Pose AI..."
                      : "Loading MediaPipe Pose AI & camera..."}
                  </p>
                  <p className="text-xs text-slate-400">
                    Runs 100% locally in your browser (first load downloads ~5 MB model).
                  </p>
                </div>
              </>
            ) : errorMessage ? (
              <>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div className="max-w-md space-y-1.5">
                  <p className="text-sm font-semibold text-white">
                    Camera Unavailable
                  </p>
                  <p className="text-xs text-slate-300">{errorMessage}</p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button variant="primary" size="md" onClick={onStartCamera}>
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    Retry Camera
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    Upload Photo / Video
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                  <Camera className="h-7 w-7" />
                </div>
                <div className="max-w-md space-y-1.5">
                  <p className="text-base font-semibold text-white">
                    Place your phone or laptop on a stand
                  </p>
                  <p className="text-xs text-slate-400">{shot.cameraGuide}</p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <Button variant="primary" size="lg" onClick={onStartCamera}>
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    Start Live AI Camera
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    Analyze Photo / Video
                  </Button>
                </div>
              </>
            )}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
