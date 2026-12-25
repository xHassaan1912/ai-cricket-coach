"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  POSE_LANDMARK,
  analyzePose,
  type CapturedFrame,
  type LandmarkPoint,
  type PoseAnalysis,
} from "@/features/biomechanics";
import type { SessionConfig } from "@/features/session-setup";
import {
  getImagePoseLandmarker,
  getVideoPoseLandmarker,
  mapLandmarks,
} from "../lib/mediapipe";
import {
  drawAnnotatedPose,
  drawPositioningGuide,
  drawSwingTrail,
} from "../lib/skeleton-renderer";
import type { CameraStatus, TrackerModelStatus } from "../types";

export interface UsePoseTrackerOptions {
  config: SessionConfig;
  showTargetGuide?: boolean;
  showSwingTrail?: boolean;
  onFrameAnalyzed?: (landmarks: LandmarkPoint[], analysis: PoseAnalysis) => void;
}

export function usePoseTracker({
  config,
  showTargetGuide = true,
  showSwingTrail = true,
  onFrameAnalyzed,
}: UsePoseTrackerOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const latestLandmarksRef = useRef<LandmarkPoint[]>([]);
  const latestAnalysisRef = useRef<PoseAnalysis | null>(null);
  const swingTrailRef = useRef<Array<{ x: number; y: number }>>([]);

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>("idle");
  const [modelStatus, setModelStatus] = useState<TrackerModelStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [mirrored, setMirrored] = useState<boolean>(true);
  const [liveAnalysis, setLiveAnalysis] = useState<PoseAnalysis | null>(null);
  const [isAnalyzingUpload, setIsAnalyzingUpload] = useState<boolean>(false);

  const configRef = useRef(config);
  const showTargetGuideRef = useRef(showTargetGuide);
  const showSwingTrailRef = useRef(showSwingTrail);
  const mirroredRef = useRef(mirrored);
  const onFrameAnalyzedRef = useRef(onFrameAnalyzed);

  useEffect(() => {
    configRef.current = config;
    swingTrailRef.current = [];
  }, [config]);

  useEffect(() => {
    showTargetGuideRef.current = showTargetGuide;
  }, [showTargetGuide]);

  useEffect(() => {
    showSwingTrailRef.current = showSwingTrail;
    if (!showSwingTrail) {
      swingTrailRef.current = [];
    }
  }, [showSwingTrail]);

  useEffect(() => {
    mirroredRef.current = mirrored;
  }, [mirrored]);

  useEffect(() => {
    onFrameAnalyzedRef.current = onFrameAnalyzed;
  }, [onFrameAnalyzed]);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    lastVideoTimeRef.current = -1;
    setCameraStatus("idle");
  }, []);

  const startCamera = useCallback(
    async (requestedFacingMode?: "user" | "environment") => {
      const targetFacing = requestedFacingMode ?? facingMode;
      stopCamera();
      setErrorMessage(null);
      setCameraStatus("starting");

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setCameraStatus("error");
        setErrorMessage(
          "Camera access is unavailable in this browser or requires HTTPS / localhost. Use Upload Photo or Video below.",
        );
        return;
      }

      try {
        setModelStatus((prev) => (prev === "ready" ? "ready" : "loading"));
        const [stream, landmarker] = await Promise.all([
          navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: targetFacing },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          }),
          getVideoPoseLandmarker(),
        ]);

        setModelStatus("ready");
        streamRef.current = stream;

        const video = videoRef.current;
        if (!video) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        video.srcObject = stream;
        await video.play();
        setCameraStatus("active");
        setMirrored(targetFacing === "user");

        const renderLoop = () => {
          const activeVideo = videoRef.current;
          const canvas = canvasRef.current;
          if (!activeVideo || !canvas || !streamRef.current) {
            return;
          }

          if (
            activeVideo.readyState >= 2 &&
            activeVideo.videoWidth > 0 &&
            activeVideo.currentTime !== lastVideoTimeRef.current
          ) {
            lastVideoTimeRef.current = activeVideo.currentTime;

            if (
              canvas.width !== activeVideo.videoWidth ||
              canvas.height !== activeVideo.videoHeight
            ) {
              canvas.width = activeVideo.videoWidth;
              canvas.height = activeVideo.videoHeight;
            }

            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.clearRect(0, 0, canvas.width, canvas.height);

              const result = landmarker.detectForVideo(
                activeVideo,
                performance.now(),
              );
              const landmarks = mapLandmarks(result.landmarks[0]);
              const analysis = analyzePose(
                landmarks,
                configRef.current.shot,
                configRef.current.handedness,
              );

              latestLandmarksRef.current = landmarks;
              latestAnalysisRef.current = analysis;
              setLiveAnalysis(analysis);

              drawPositioningGuide(
                ctx,
                canvas.width,
                canvas.height,
                analysis.bodyVisible,
              );

              if (landmarks.length > 0) {
                if (showSwingTrailRef.current) {
                  const isBadminton =
                    configRef.current.shot === "badminton_smash";
                  const useRightWrist = isBadminton
                    ? configRef.current.handedness === "right"
                    : configRef.current.handedness === "left";
                  const trackedWristIdx = useRightWrist
                    ? POSE_LANDMARK.RIGHT_WRIST
                    : POSE_LANDMARK.LEFT_WRIST;
                  const wrist = landmarks[trackedWristIdx];
                  if (wrist && (wrist.visibility ?? 1) >= 0.45) {
                    swingTrailRef.current.push({ x: wrist.x, y: wrist.y });
                    if (swingTrailRef.current.length > 18) {
                      swingTrailRef.current.shift();
                    }
                    drawSwingTrail(
                      ctx,
                      swingTrailRef.current,
                      canvas.width,
                      canvas.height,
                      mirroredRef.current,
                    );
                  }
                }

                drawAnnotatedPose(ctx, landmarks, analysis, {
                  width: canvas.width,
                  height: canvas.height,
                  mirrored: mirroredRef.current,
                  showTargetGuide: showTargetGuideRef.current,
                  showAngles: true,
                  showCorrectionArrows: showTargetGuideRef.current,
                });
              }

              onFrameAnalyzedRef.current?.(landmarks, analysis);
            }
          }

          rafRef.current = requestAnimationFrame(renderLoop);
        };

        rafRef.current = requestAnimationFrame(renderLoop);
      } catch (err) {
        stopCamera();
        setCameraStatus("error");
        const message =
          err instanceof Error
            ? err.message
            : "Could not access camera or load pose model.";
        if (
          message.toLowerCase().includes("permission") ||
          message.toLowerCase().includes("denied")
        ) {
          setErrorMessage(
            "Camera permission was denied. Allow camera access and retry, or upload a photo/video clip below.",
          );
        } else {
          setErrorMessage(
            `${message}. You can retry or use Upload Photo / Video fallback below.`,
          );
        }
      }
    },
    [facingMode, stopCamera],
  );

  const toggleFacingMode = useCallback(() => {
    const next = facingMode === "user" ? "environment" : "user";
    setFacingMode(next);
    if (cameraStatus === "active") {
      void startCamera(next);
    }
  }, [cameraStatus, facingMode, startCamera]);

  const captureCurrentSnapshot = useCallback((): CapturedFrame | null => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    const maxW = 720;
    const scale = Math.min(1, maxW / video.videoWidth);
    const outW = Math.round(video.videoWidth * scale);
    const outH = Math.round(video.videoHeight * scale);

    const offscreen = document.createElement("canvas");
    offscreen.width = outW;
    offscreen.height = outH;
    const ctx = offscreen.getContext("2d");
    if (!ctx) return null;

    if (mirroredRef.current) {
      ctx.translate(outW, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, outW, outH);

    // Mirror landmarks horizontally when snapshot image itself is mirrored so report overlay aligns 1:1
    const rawLandmarks = latestLandmarksRef.current;
    const alignedLandmarks = mirroredRef.current
      ? rawLandmarks.map((pt) => ({ ...pt, x: 1 - pt.x }))
      : rawLandmarks;

    const analysis = analyzePose(
      alignedLandmarks,
      configRef.current.shot,
      configRef.current.handedness,
    );

    return {
      timestampMs: Date.now(),
      dataUrl: offscreen.toDataURL("image/jpeg", 0.86),
      landmarks: alignedLandmarks,
      analysis,
    };
  }, []);

  const analyzeUploadedFile = useCallback(
    async (file: File): Promise<CapturedFrame[]> => {
      setIsAnalyzingUpload(true);
      setErrorMessage(null);
      try {
        setModelStatus((prev) => (prev === "ready" ? "ready" : "loading"));
        const landmarker = await getImagePoseLandmarker();
        setModelStatus("ready");

        if (file.type.startsWith("image/")) {
          const url = URL.createObjectURL(file);
          try {
            const img = await new Promise<HTMLImageElement>((resolve, reject) => {
              const el = new Image();
              el.onload = () => resolve(el);
              el.onerror = () => reject(new Error("Could not decode uploaded image."));
              el.src = url;
            });

            const maxW = 960;
            const scale = Math.min(1, maxW / img.naturalWidth);
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.naturalWidth * scale);
            canvas.height = Math.round(img.naturalHeight * scale);
            const ctx = canvas.getContext("2d");
            if (!ctx) return [];
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            const res = landmarker.detect(canvas);
            const landmarks = mapLandmarks(res.landmarks[0]);
            const analysis = analyzePose(
              landmarks,
              configRef.current.shot,
              configRef.current.handedness,
            );

            return [
              {
                timestampMs: 0,
                dataUrl: canvas.toDataURL("image/jpeg", 0.9),
                landmarks,
                analysis,
              },
            ];
          } finally {
            URL.revokeObjectURL(url);
          }
        }

        if (file.type.startsWith("video/")) {
          const url = URL.createObjectURL(file);
          try {
            const video = document.createElement("video");
            video.src = url;
            video.muted = true;
            video.playsInline = true;
            video.crossOrigin = "anonymous";

            await new Promise<void>((resolve, reject) => {
              video.onloadedmetadata = () => resolve();
              video.onerror = () => reject(new Error("Could not decode uploaded video."));
            });

            const duration = Math.min(video.duration || 5, 10);
            const sampleCount = Math.max(4, Math.min(16, Math.ceil(duration * 3)));
            const frames: CapturedFrame[] = [];

            const maxW = 720;
            const scale = Math.min(1, maxW / (video.videoWidth || 720));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round((video.videoWidth || 720) * scale);
            canvas.height = Math.round((video.videoHeight || 480) * scale);
            const ctx = canvas.getContext("2d");
            if (!ctx) return [];

            for (let i = 0; i < sampleCount; i++) {
              const targetTime =
                sampleCount === 1 ? 0 : (i / (sampleCount - 1)) * duration;

              await new Promise<void>((resolve) => {
                const onSeeked = () => {
                  video.removeEventListener("seeked", onSeeked);
                  resolve();
                };
                video.addEventListener("seeked", onSeeked);
                video.currentTime = Math.min(targetTime, Math.max(0, duration - 0.05));
              });

              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              const res = landmarker.detect(canvas);
              const landmarks = mapLandmarks(res.landmarks[0]);
              const analysis = analyzePose(
                landmarks,
                configRef.current.shot,
                configRef.current.handedness,
              );

              frames.push({
                timestampMs: Math.round(targetTime * 1000),
                dataUrl: canvas.toDataURL("image/jpeg", 0.85),
                landmarks,
                analysis,
              });
            }

            return frames;
          } finally {
            URL.revokeObjectURL(url);
          }
        }

        throw new Error("Unsupported file type. Please upload an image or video.");
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to analyze uploaded file.";
        setErrorMessage(msg);
        return [];
      } finally {
        setIsAnalyzingUpload(false);
      }
    },
    [],
  );

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return {
    videoRef,
    canvasRef,
    cameraStatus,
    modelStatus,
    errorMessage,
    mirrored,
    setMirrored,
    facingMode,
    liveAnalysis,
    isAnalyzingUpload,
    startCamera,
    stopCamera,
    toggleFacingMode,
    captureCurrentSnapshot,
    analyzeUploadedFile,
  };
}
