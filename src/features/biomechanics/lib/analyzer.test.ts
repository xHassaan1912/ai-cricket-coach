import { describe, expect, it } from "vitest";
import { calculateAngleDegrees } from "./angles";
import { analyzePose, selectPeakFrameIndex } from "./analyzer";
import {
  POSE_LANDMARK,
  type CapturedFrame,
  type LandmarkPoint,
} from "../types";

function makeBaseLandmarks(): LandmarkPoint[] {
  const pts: LandmarkPoint[] = Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: 0.95,
  }));

  // Balanced Cover Drive pose for a Right-Handed batsman (Left = front/lead side)
  pts[POSE_LANDMARK.NOSE] = { x: 0.48, y: 0.18, visibility: 0.99 };
  pts[POSE_LANDMARK.LEFT_EYE] = { x: 0.46, y: 0.17, visibility: 0.99 };
  pts[POSE_LANDMARK.RIGHT_EYE] = { x: 0.5, y: 0.17, visibility: 0.99 };
  pts[POSE_LANDMARK.LEFT_EAR] = { x: 0.44, y: 0.18, visibility: 0.99 };
  pts[POSE_LANDMARK.RIGHT_EAR] = { x: 0.52, y: 0.18, visibility: 0.99 };

  // Shoulders (width = 0.16)
  pts[POSE_LANDMARK.LEFT_SHOULDER] = { x: 0.42, y: 0.32, visibility: 0.99 };
  pts[POSE_LANDMARK.RIGHT_SHOULDER] = { x: 0.58, y: 0.32, visibility: 0.99 };

  // Left arm (lead arm for right-hander): elbow angle ~138 deg
  pts[POSE_LANDMARK.LEFT_ELBOW] = { x: 0.34, y: 0.42, visibility: 0.99 };
  pts[POSE_LANDMARK.LEFT_WRIST] = { x: 0.33, y: 0.55, visibility: 0.99 };

  // Right arm (straight ~175 deg so mirroring test catches swapped handedness)
  pts[POSE_LANDMARK.RIGHT_ELBOW] = { x: 0.64, y: 0.44, visibility: 0.99 };
  pts[POSE_LANDMARK.RIGHT_WRIST] = { x: 0.7, y: 0.56, visibility: 0.99 };

  // Hips
  pts[POSE_LANDMARK.LEFT_HIP] = { x: 0.44, y: 0.54, visibility: 0.99 };
  pts[POSE_LANDMARK.RIGHT_HIP] = { x: 0.56, y: 0.54, visibility: 0.99 };

  // Left leg (front leg for right-hander): knee bend ~138 deg
  pts[POSE_LANDMARK.LEFT_KNEE] = { x: 0.34, y: 0.72, visibility: 0.99 };
  pts[POSE_LANDMARK.LEFT_ANKLE] = { x: 0.36, y: 0.9, visibility: 0.99 };

  // Right leg (back leg): straight ~175 deg; ankle span = 0.28 => ratio 0.28 / 0.16 = 1.75
  pts[POSE_LANDMARK.RIGHT_KNEE] = { x: 0.6, y: 0.72, visibility: 0.99 };
  pts[POSE_LANDMARK.RIGHT_ANKLE] = { x: 0.64, y: 0.9, visibility: 0.99 };

  return pts;
}

describe("calculateAngleDegrees", () => {
  it("computes 90 degrees for a right angle", () => {
    const angle = calculateAngleDegrees(
      { x: 0, y: 1 },
      { x: 0, y: 0 },
      { x: 1, y: 0 },
    );
    expect(angle).toBeCloseTo(90, 1);
  });

  it("computes 180 degrees for a straight line", () => {
    const angle = calculateAngleDegrees(
      { x: 0, y: 0 },
      { x: 0.5, y: 0 },
      { x: 1, y: 0 },
    );
    expect(angle).toBeCloseTo(180, 1);
  });
});

describe("analyzePose", () => {
  it("scores an ideal Right-Handed Cover Drive >= 85 with all metrics good", () => {
    const landmarks = makeBaseLandmarks();
    const result = analyzePose(landmarks, "cover_drive", "right");

    expect(result.bodyVisible).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(85);
    expect(result.metrics).toHaveLength(4);
    expect(result.metrics.every((m) => m.status === "good")).toBe(true);
  });

  it("mirrors front knee and lead elbow when handedness switches to Left-Handed", () => {
    const landmarks = makeBaseLandmarks();
    const righty = analyzePose(landmarks, "cover_drive", "right");
    const lefty = analyzePose(landmarks, "cover_drive", "left");

    const rightyKnee = righty.metrics.find((m) => m.key === "frontKnee");
    const leftyKnee = lefty.metrics.find((m) => m.key === "frontKnee");

    expect(rightyKnee?.jointIndices).toContain(POSE_LANDMARK.LEFT_KNEE);
    expect(leftyKnee?.jointIndices).toContain(POSE_LANDMARK.RIGHT_KNEE);
    expect(rightyKnee?.status).toBe("good");
    expect(leftyKnee?.status).toBe("needs_fix");
    expect(leftyKnee?.correctionArrow?.jointIndex).toBe(POSE_LANDMARK.RIGHT_KNEE);
  });

  it("handles low-visibility landmarks gracefully without NaN", () => {
    const landmarks = makeBaseLandmarks();
    landmarks[POSE_LANDMARK.LEFT_ANKLE].visibility = 0.1;
    landmarks[POSE_LANDMARK.LEFT_KNEE].visibility = 0.2;

    const result = analyzePose(landmarks, "stance", "right");
    expect(result.bodyVisible).toBe(false);
    expect(result.score).toBe(0);
    expect(Number.isNaN(result.score)).toBe(false);
    expect(result.statusLabel).toBe("Step Into Frame");
  });

  it("flags straight front knee on Cover Drive with a directional correction arrow", () => {
    const landmarks = makeBaseLandmarks();
    landmarks[POSE_LANDMARK.LEFT_KNEE] = { x: 0.4, y: 0.72, visibility: 0.99 };
    landmarks[POSE_LANDMARK.LEFT_ANKLE] = { x: 0.36, y: 0.9, visibility: 0.99 };

    const result = analyzePose(landmarks, "cover_drive", "right");
    const knee = result.metrics.find((m) => m.key === "frontKnee");

    expect(knee?.status).toBe("needs_fix");
    expect(knee?.correctionArrow).toBeDefined();
    expect(result.correctionArrows.length).toBeGreaterThan(0);
  });

  it("evaluates dominant racket arm and mirrors cleanly for Badminton Smash", () => {
    const landmarks = makeBaseLandmarks();
    // Cock RIGHT arm into ~95° overhead smash trophy load for Right-Handed badminton player
    landmarks[POSE_LANDMARK.RIGHT_SHOULDER] = { x: 0.58, y: 0.32, visibility: 0.99 };
    landmarks[POSE_LANDMARK.RIGHT_ELBOW] = { x: 0.7, y: 0.28, visibility: 0.99 };
    landmarks[POSE_LANDMARK.RIGHT_WRIST] = { x: 0.66, y: 0.14, visibility: 0.99 };

    const rightySmash = analyzePose(landmarks, "badminton_smash", "right");
    const leftySmash = analyzePose(landmarks, "badminton_smash", "left");

    const rightyElbow = rightySmash.metrics.find((m) => m.key === "leadElbow");
    const leftyElbow = leftySmash.metrics.find((m) => m.key === "leadElbow");

    expect(rightySmash.bodyVisible).toBe(true);
    expect(rightySmash.score).toBeGreaterThanOrEqual(85);
    expect(rightyElbow?.jointIndices).toContain(POSE_LANDMARK.RIGHT_ELBOW);
    expect(leftyElbow?.jointIndices).toContain(POSE_LANDMARK.LEFT_ELBOW);
  });
});

describe("selectPeakFrameIndex", () => {
  it("returns -1 when clip has no visible frames", () => {
    expect(selectPeakFrameIndex([], "cover_drive", "right")).toBe(-1);
  });

  it("picks the peak shot frame over an idle standing frame", () => {
    const ideal = makeBaseLandmarks();
    const idle = makeBaseLandmarks();
    // Straight legs, narrow stance -> poor cover drive extension
    idle[POSE_LANDMARK.LEFT_KNEE] = { x: 0.44, y: 0.72, visibility: 0.99 };
    idle[POSE_LANDMARK.LEFT_ANKLE] = { x: 0.44, y: 0.9, visibility: 0.99 };
    idle[POSE_LANDMARK.RIGHT_ANKLE] = { x: 0.56, y: 0.9, visibility: 0.99 };

    const frames: CapturedFrame[] = [
      {
        timestampMs: 0,
        dataUrl: "data:image/png;base64,a",
        landmarks: idle,
        analysis: analyzePose(idle, "cover_drive", "right"),
      },
      {
        timestampMs: 500,
        dataUrl: "data:image/png;base64,b",
        landmarks: ideal,
        analysis: analyzePose(ideal, "cover_drive", "right"),
      },
    ];

    expect(selectPeakFrameIndex(frames, "cover_drive", "right")).toBe(1);
  });
});
