import type { LandmarkPoint } from "../types";

export function distance2D(a: LandmarkPoint, b: LandmarkPoint): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

/**
 * Computes the interior angle at vertex B (between segments BA and BC) in degrees [0, 180].
 */
export function calculateAngleDegrees(
  a: LandmarkPoint,
  b: LandmarkPoint,
  c: LandmarkPoint,
): number {
  const bax = a.x - b.x;
  const bay = a.y - b.y;
  const bcx = c.x - b.x;
  const bcy = c.y - b.y;

  const magBA = Math.hypot(bax, bay);
  const magBC = Math.hypot(bcx, bcy);
  if (magBA < 1e-6 || magBC < 1e-6) {
    return 0;
  }

  const cosTheta = Math.max(
    -1,
    Math.min(1, (bax * bcx + bay * bcy) / (magBA * magBC)),
  );
  return (Math.acos(cosTheta) * 180) / Math.PI;
}

/**
 * Computes deviation from horizontal level in degrees [0, 90] using left and right head landmarks.
 */
export function calculateHeadTiltDegrees(
  leftPoint: LandmarkPoint,
  rightPoint: LandmarkPoint,
): number {
  const dx = Math.abs(rightPoint.x - leftPoint.x);
  const dy = Math.abs(rightPoint.y - leftPoint.y);
  if (dx < 1e-6 && dy < 1e-6) {
    return 0;
  }
  return (Math.atan2(dy, Math.max(dx, 1e-6)) * 180) / Math.PI;
}

/**
 * Horizontal ankle stance width divided by shoulder width.
 * Uses horizontal separation (dx) so front/back 2D vertical depth cannot fake a wide stride.
 */
export function calculateStanceRatio(
  leftShoulder: LandmarkPoint,
  rightShoulder: LandmarkPoint,
  leftAnkle: LandmarkPoint,
  rightAnkle: LandmarkPoint,
): number {
  const shoulderWidth = Math.max(distance2D(leftShoulder, rightShoulder), 0.08);
  const horizontalAnkleSpan = Math.abs(leftAnkle.x - rightAnkle.x);
  return horizontalAnkleSpan / shoulderWidth;
}

/**
 * Computes torso lean angle from pure vertical (0 deg = upright, higher = athletic lean or slouch).
 */
export function calculateTorsoLeanDegrees(
  leftShoulder: LandmarkPoint,
  rightShoulder: LandmarkPoint,
  leftHip: LandmarkPoint,
  rightHip: LandmarkPoint,
): number {
  const midShoulderX = (leftShoulder.x + rightShoulder.x) / 2;
  const midShoulderY = (leftShoulder.y + rightShoulder.y) / 2;
  const midHipX = (leftHip.x + rightHip.x) / 2;
  const midHipY = (leftHip.y + rightHip.y) / 2;

  const dx = Math.abs(midShoulderX - midHipX);
  const dy = Math.abs(midHipY - midShoulderY);
  if (dx < 1e-6 && dy < 1e-6) {
    return 0;
  }
  return (Math.atan2(dx, Math.max(dy, 1e-6)) * 180) / Math.PI;
}
