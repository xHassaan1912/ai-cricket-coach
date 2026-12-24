export type TrackerModelStatus = "idle" | "loading" | "ready" | "error";

export type CameraStatus = "idle" | "starting" | "active" | "error";

export interface DrawPoseOptions {
  width: number;
  height: number;
  mirrored?: boolean;
  showTargetGuide?: boolean;
  showAngles?: boolean;
  showCorrectionArrows?: boolean;
}
