import type { Handedness, ShotType } from "@/types";

export interface LandmarkPoint {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export const POSE_LANDMARK = {
  NOSE: 0,
  LEFT_EYE: 2,
  RIGHT_EYE: 5,
  LEFT_EAR: 7,
  RIGHT_EAR: 8,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

export type MetricKey =
  | "frontKnee"
  | "leadElbow"
  | "headLevel"
  | "stanceBase"
  | "torsoLean";

export type MetricStatus = "good" | "warning" | "needs_fix";

export interface CorrectionArrow {
  jointIndex: number;
  dx: number;
  dy: number;
  label: string;
}

export interface MetricEvaluation {
  key: MetricKey;
  label: string;
  value: number;
  unit: "deg" | "ratio";
  targetMin: number;
  targetMax: number;
  targetLabel: string;
  status: MetricStatus;
  jointIndices: number[];
  feedback: string;
  correctionArrow?: CorrectionArrow;
}

export interface MetricTarget {
  min: number;
  max: number;
  tolerance: number;
  unit: "deg" | "ratio";
  label: string;
}

export interface ShotDefinition {
  id: ShotType;
  title: string;
  subtitle: string;
  cameraGuide: string;
  checklist: string[];
  targets: Record<MetricKey, MetricTarget>;
}

export interface PoseAnalysis {
  bodyVisible: boolean;
  score: number;
  statusLabel: "Pro Form" | "Good Form" | "Needs Fix" | "Step Into Frame";
  shot: ShotType;
  handedness: Handedness;
  metrics: MetricEvaluation[];
  jointStatus: Record<number, MetricStatus>;
  primaryTip: string;
  voiceCue: string;
  correctionArrows: CorrectionArrow[];
}

export interface CapturedFrame {
  timestampMs: number;
  dataUrl: string;
  landmarks: LandmarkPoint[];
  analysis: PoseAnalysis;
}
