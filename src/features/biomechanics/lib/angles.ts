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
 * Ratio of ankle stance span to shoulder width.
 */
export function calculateStanceRatio(
  leftShoulder: LandmarkPoint,
  rightShoulder: LandmarkPoint,
  leftAnkle: LandmarkPoint,
  rightAnkle: LandmarkPoint,
): number {
  const shoulderWidth = distance2D(leftShoulder, rightShoulder);
  if (shoulderWidth < 0.01) {
    return 0;
  }
  const ankleSpan = distance2D(leftAnkle, rightAnkle);
  return ankleSpan / shoulderWidth;
}
