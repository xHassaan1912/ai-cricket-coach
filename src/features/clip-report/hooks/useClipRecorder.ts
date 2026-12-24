"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  selectPeakFrameIndex,
  type CapturedFrame,
} from "@/features/biomechanics";
import type { SessionConfig } from "@/features/session-setup";
import type { ClipSessionResult, RecorderPhase } from "../types";

export interface UseClipRecorderOptions {
  config: SessionConfig;
  captureSnapshot: () => CapturedFrame | null;
  onCountdownCue?: (text: string) => void;
  onComplete: (result: ClipSessionResult) => void;
}

const COUNTDOWN_SECONDS = 3;
const RECORD_DURATION_MS = 5000;
const SAMPLE_INTERVAL_MS = 180;

export function useClipRecorder({
  config,
  captureSnapshot,
  onCountdownCue,
  onComplete,
}: UseClipRecorderOptions) {
  const [phase, setPhase] = useState<RecorderPhase>("idle");
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);
  const [recordingProgress, setRecordingProgress] = useState<number | null>(null);

  const timersRef = useRef<number[]>([]);
  const intervalRef = useRef<number | null>(null);
  const framesRef = useRef<CapturedFrame[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const cancelRecording = useCallback(() => {
    clearTimers();
    framesRef.current = [];
    setPhase("idle");
    setCountdownSeconds(null);
    setRecordingProgress(null);
  }, [clearTimers]);

  const startClipCapture = useCallback(() => {
    clearTimers();
    framesRef.current = [];
    setPhase("countdown");
    setCountdownSeconds(COUNTDOWN_SECONDS);
    setRecordingProgress(null);
    onCountdownCue?.("Get ready. 3");

    for (let sec = COUNTDOWN_SECONDS - 1; sec >= 1; sec--) {
      const delay = (COUNTDOWN_SECONDS - sec) * 1000;
      const t = window.setTimeout(() => {
        setCountdownSeconds(sec);
        onCountdownCue?.(String(sec));
      }, delay);
      timersRef.current.push(t);
    }

    const startRecTimer = window.setTimeout(() => {
      setCountdownSeconds(null);
      setPhase("recording");
      setRecordingProgress(0);
      onCountdownCue?.("Play your shot now!");

      const startedAt = Date.now();
      const firstFrame = captureSnapshot();
      if (firstFrame) {
        framesRef.current.push(firstFrame);
      }

      intervalRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const progress = Math.min(1, elapsed / RECORD_DURATION_MS);
        setRecordingProgress(progress);

        const snap = captureSnapshot();
        if (snap) {
          framesRef.current.push(snap);
        }

        if (elapsed >= RECORD_DURATION_MS) {
          clearTimers();
          const captured = [...framesRef.current];
          framesRef.current = [];
          setPhase("idle");
          setRecordingProgress(null);

          const peakIndex = selectPeakFrameIndex(
            captured,
            config.shot,
            config.handedness,
          );
          onCountdownCue?.("Shot captured! Opening your visual report.");
          onComplete({
            frames: captured,
            peakIndex,
            source: "live_clip",
          });
        }
      }, SAMPLE_INTERVAL_MS);
    }, COUNTDOWN_SECONDS * 1000);

    timersRef.current.push(startRecTimer);
  }, [captureSnapshot, clearTimers, config.handedness, config.shot, onComplete, onCountdownCue]);

  useEffect(() => {
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  return {
    phase,
    countdownSeconds,
    recordingProgress,
    startClipCapture,
    cancelRecording,
  };
}
