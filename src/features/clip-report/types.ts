import type { CapturedFrame } from "@/features/biomechanics";

export type RecorderPhase = "idle" | "countdown" | "recording";

export interface ClipSessionResult {
  frames: CapturedFrame[];
  peakIndex: number;
  source: "live_clip" | "upload";
}
