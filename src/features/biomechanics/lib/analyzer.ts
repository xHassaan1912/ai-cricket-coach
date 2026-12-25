import type { Handedness, ShotType } from "@/types";
import {
  POSE_LANDMARK,
  type CapturedFrame,
  type CorrectionArrow,
  type LandmarkPoint,
  type MetricEvaluation,
  type MetricKey,
  type MetricStatus,
  type MetricTarget,
  type PoseAnalysis,
} from "../types";
import {
  calculateAngleDegrees,
  calculateHeadTiltDegrees,
  calculateStanceRatio,
} from "./angles";
import { SHOT_DEFINITIONS } from "./shot-rules";

const MIN_VISIBILITY = 0.45;

const REQUIRED_INDICES = [
  POSE_LANDMARK.LEFT_SHOULDER,
  POSE_LANDMARK.RIGHT_SHOULDER,
  POSE_LANDMARK.LEFT_ELBOW,
  POSE_LANDMARK.RIGHT_ELBOW,
  POSE_LANDMARK.LEFT_WRIST,
  POSE_LANDMARK.RIGHT_WRIST,
  POSE_LANDMARK.LEFT_HIP,
  POSE_LANDMARK.RIGHT_HIP,
  POSE_LANDMARK.LEFT_KNEE,
  POSE_LANDMARK.RIGHT_KNEE,
  POSE_LANDMARK.LEFT_ANKLE,
  POSE_LANDMARK.RIGHT_ANKLE,
] as const;

function isBodyVisible(landmarks: LandmarkPoint[]): boolean {
  if (landmarks.length < 29) {
    return false;
  }
  return REQUIRED_INDICES.every((idx) => {
    const pt = landmarks[idx];
    if (!pt || Number.isNaN(pt.x) || Number.isNaN(pt.y)) {
      return false;
    }
    const vis = pt.visibility ?? 1;
    return vis >= MIN_VISIBILITY;
  });
}

function evaluateRange(value: number, target: MetricTarget): MetricStatus {
  if (value >= target.min && value <= target.max) {
    return "good";
  }
  if (
    value >= target.min - target.tolerance &&
    value <= target.max + target.tolerance
  ) {
    return "warning";
  }
  return "needs_fix";
}

function formatTargetLabel(target: MetricTarget): string {
  if (target.unit === "deg") {
    return target.min === 0
      ? `≤ ${target.max}°`
      : `${target.min}°–${target.max}°`;
  }
  return `${target.min.toFixed(1)}x–${target.max.toFixed(1)}x`;
}

function buildFeedbackAndArrow(
  key: MetricKey,
  value: number,
  target: MetricTarget,
  status: MetricStatus,
  primaryJointIndex: number,
  handedness: Handedness,
): { feedback: string; correctionArrow?: CorrectionArrow } {
  const leadDirX = handedness === "right" ? -1 : 1;

  if (status === "good") {
    switch (key) {
      case "frontKnee":
        return { feedback: "Front knee bend is right in the power zone." };
      case "leadElbow":
        return { feedback: "Lead elbow position is strong and controlled." };
      case "headLevel":
        return { feedback: "Head is level and balanced over the ball." };
      case "stanceBase":
        return { feedback: "Footwork base gives great stability." };
    }
  }

  switch (key) {
    case "frontKnee":
      if (value > target.max) {
        return {
          feedback: `Bend your front knee more (${Math.round(value)}° now, aim for ${formatTargetLabel(target)}).`,
          correctionArrow: {
            jointIndex: primaryJointIndex,
            dx: leadDirX * 0.06,
            dy: 0.05,
            label: "Bend knee",
          },
        };
      }
      return {
        feedback: `Don't collapse the front knee too deep (${Math.round(value)}°, aim for ${formatTargetLabel(target)}).`,
        correctionArrow: {
          jointIndex: primaryJointIndex,
          dx: -leadDirX * 0.04,
          dy: -0.06,
          label: "Lift knee",
        },
      };

    case "leadElbow":
      if (value < target.min) {
        return {
          feedback: `Extend and lift your lead elbow (${Math.round(value)}°, aim for ${formatTargetLabel(target)}).`,
          correctionArrow: {
            jointIndex: primaryJointIndex,
            dx: leadDirX * 0.04,
            dy: -0.07,
            label: "Elbow up",
          },
        };
      }
      return {
        feedback: `Keep a slight athletic bend in your lead elbow (${Math.round(value)}°, aim for ${formatTargetLabel(target)}).`,
        correctionArrow: {
          jointIndex: primaryJointIndex,
          dx: -leadDirX * 0.04,
          dy: -0.05,
          label: "Tuck elbow",
        },
      };

    case "headLevel":
      return {
        feedback: `Keep your head level and eyes flat (${Math.round(value)}° tilt, keep ${formatTargetLabel(target)}).`,
        correctionArrow: {
          jointIndex: primaryJointIndex,
          dx: 0,
          dy: -0.06,
          label: "Level head",
        },
      };

    case "stanceBase":
      if (value < target.min) {
        return {
          feedback: `Widen your stride base (${value.toFixed(2)}x, aim for ${formatTargetLabel(target)}).`,
          correctionArrow: {
            jointIndex: primaryJointIndex,
            dx: leadDirX * 0.08,
            dy: 0,
            label: "Wider base",
          },
        };
      }
      return {
        feedback: `Bring your feet slightly closer so you stay balanced (${value.toFixed(2)}x, aim for ${formatTargetLabel(target)}).`,
        correctionArrow: {
          jointIndex: primaryJointIndex,
          dx: -leadDirX * 0.07,
          dy: 0,
          label: "Tighter base",
        },
      };
  }
}

function metricScore(value: number, target: MetricTarget): number {
  if (value >= target.min && value <= target.max) {
    return 100;
  }
  const distance = value < target.min ? target.min - value : value - target.max;
  const maxPenaltySpan = Math.max(target.tolerance * 3, 1e-3);
  const ratio = Math.min(1, distance / maxPenaltySpan);
  return Math.round(Math.max(20, 100 - ratio * 80));
}

function worstStatus(a: MetricStatus | undefined, b: MetricStatus): MetricStatus {
  const rank: Record<MetricStatus, number> = {
    good: 0,
    warning: 1,
    needs_fix: 2,
  };
  if (!a) return b;
  return rank[b] > rank[a] ? b : a;
}

export function analyzePose(
  landmarks: LandmarkPoint[],
  shot: ShotType,
  handedness: Handedness,
): PoseAnalysis {
  const shotDef = SHOT_DEFINITIONS[shot];

  if (!isBodyVisible(landmarks)) {
    return {
      bodyVisible: false,
      score: 0,
      statusLabel: "Step Into Frame",
      shot,
      handedness,
      metrics: [],
      jointStatus: {},
      primaryTip: shotDef.cameraGuide,
      voiceCue: "Step back so your full body from head to ankles is visible.",
      correctionArrows: [],
    };
  }

  // Right-handed cricket batsman leads with LEFT leg & LEFT arm; Left-handed mirrors to RIGHT.
  // For Badminton Smash, the racket arm is the DOMINANT arm (RIGHT for right-handed, LEFT for left-handed).
  const isBadminton = shot === "badminton_smash";

  const frontHipIdx =
    handedness === "right" ? POSE_LANDMARK.LEFT_HIP : POSE_LANDMARK.RIGHT_HIP;
  const frontKneeIdx =
    handedness === "right" ? POSE_LANDMARK.LEFT_KNEE : POSE_LANDMARK.RIGHT_KNEE;
  const frontAnkleIdx =
    handedness === "right"
      ? POSE_LANDMARK.LEFT_ANKLE
      : POSE_LANDMARK.RIGHT_ANKLE;

  const useRightArm = isBadminton ? handedness === "right" : handedness === "left";
  const leadShoulderIdx = useRightArm
    ? POSE_LANDMARK.RIGHT_SHOULDER
    : POSE_LANDMARK.LEFT_SHOULDER;
  const leadElbowIdx = useRightArm
    ? POSE_LANDMARK.RIGHT_ELBOW
    : POSE_LANDMARK.LEFT_ELBOW;
  const leadWristIdx = useRightArm
    ? POSE_LANDMARK.RIGHT_WRIST
    : POSE_LANDMARK.LEFT_WRIST;

  const frontKneeVal = calculateAngleDegrees(
    landmarks[frontHipIdx],
    landmarks[frontKneeIdx],
    landmarks[frontAnkleIdx],
  );
  const leadElbowVal = calculateAngleDegrees(
    landmarks[leadShoulderIdx],
    landmarks[leadElbowIdx],
    landmarks[leadWristIdx],
  );

  const leftHead =
    (landmarks[POSE_LANDMARK.LEFT_EAR]?.visibility ?? 0) >= MIN_VISIBILITY
      ? landmarks[POSE_LANDMARK.LEFT_EAR]
      : landmarks[POSE_LANDMARK.LEFT_EYE];
  const rightHead =
    (landmarks[POSE_LANDMARK.RIGHT_EAR]?.visibility ?? 0) >= MIN_VISIBILITY
      ? landmarks[POSE_LANDMARK.RIGHT_EAR]
      : landmarks[POSE_LANDMARK.RIGHT_EYE];
  const headTiltVal = calculateHeadTiltDegrees(leftHead, rightHead);

  const stanceRatioVal = calculateStanceRatio(
    landmarks[POSE_LANDMARK.LEFT_SHOULDER],
    landmarks[POSE_LANDMARK.RIGHT_SHOULDER],
    landmarks[POSE_LANDMARK.LEFT_ANKLE],
    landmarks[POSE_LANDMARK.RIGHT_ANKLE],
  );

  const rawEntries: Array<{
    key: MetricKey;
    value: number;
    jointIndices: number[];
    primaryJoint: number;
  }> = [
    {
      key: "frontKnee",
      value: Math.round(frontKneeVal * 10) / 10,
      jointIndices: [frontHipIdx, frontKneeIdx, frontAnkleIdx],
      primaryJoint: frontKneeIdx,
    },
    {
      key: "leadElbow",
      value: Math.round(leadElbowVal * 10) / 10,
      jointIndices: [leadShoulderIdx, leadElbowIdx, leadWristIdx],
      primaryJoint: leadElbowIdx,
    },
    {
      key: "headLevel",
      value: Math.round(headTiltVal * 10) / 10,
      jointIndices: [
        POSE_LANDMARK.NOSE,
        POSE_LANDMARK.LEFT_EAR,
        POSE_LANDMARK.RIGHT_EAR,
      ],
      primaryJoint: POSE_LANDMARK.NOSE,
    },
    {
      key: "stanceBase",
      value: Math.round(stanceRatioVal * 100) / 100,
      jointIndices: [POSE_LANDMARK.LEFT_ANKLE, POSE_LANDMARK.RIGHT_ANKLE],
      primaryJoint: frontAnkleIdx,
    },
  ];

  const jointStatus: Record<number, MetricStatus> = {};
  const correctionArrows: CorrectionArrow[] = [];
  let totalScore = 0;

  const metrics: MetricEvaluation[] = rawEntries.map((entry) => {
    const target = shotDef.targets[entry.key];
    const status = evaluateRange(entry.value, target);
    const { feedback, correctionArrow } = buildFeedbackAndArrow(
      entry.key,
      entry.value,
      target,
      status,
      entry.primaryJoint,
      handedness,
    );

    totalScore += metricScore(entry.value, target);

    for (const jIdx of entry.jointIndices) {
      jointStatus[jIdx] = worstStatus(jointStatus[jIdx], status);
    }
    if (correctionArrow) {
      correctionArrows.push(correctionArrow);
    }

    return {
      key: entry.key,
      label: target.label,
      value: entry.value,
      unit: target.unit,
      targetMin: target.min,
      targetMax: target.max,
      targetLabel: formatTargetLabel(target),
      status,
      jointIndices: entry.jointIndices,
      feedback,
      correctionArrow,
    };
  });

  const score = Math.round(totalScore / metrics.length);
  const statusLabel: PoseAnalysis["statusLabel"] =
    score >= 85 ? "Pro Form" : score >= 68 ? "Good Form" : "Needs Fix";

  const worstMetric =
    metrics.find((m) => m.status === "needs_fix") ??
    metrics.find((m) => m.status === "warning");

  const primaryTip = worstMetric
    ? worstMetric.feedback
    : `Textbook ${shotDef.title}! Great balance and alignment.`;

  const voiceCue = worstMetric
    ? worstMetric.feedback.replace(/\([^)]*\)/g, "").trim()
    : `Great ${shotDef.title}! Score ${score} out of 100.`;

  return {
    bodyVisible: true,
    score,
    statusLabel,
    shot,
    handedness,
    metrics,
    jointStatus,
    primaryTip,
    voiceCue,
    correctionArrows,
  };
}

/**
 * Selects the best peak-shot frame index from a captured clip.
 * Prioritizes visible frames with active stride/shot extension and highest form alignment.
 */
export function selectPeakFrameIndex(
  frames: CapturedFrame[],
  shot: ShotType,
  handedness: Handedness,
): number {
  let bestIdx = -1;
  let bestRank = -Infinity;

  frames.forEach((frame, idx) => {
    const analysis =
      frame.analysis.shot === shot && frame.analysis.handedness === handedness
        ? frame.analysis
        : analyzePose(frame.landmarks, shot, handedness);

    if (!analysis.bodyVisible) {
      return;
    }

    const stanceMetric = analysis.metrics.find((m) => m.key === "stanceBase");
    const kneeMetric = analysis.metrics.find((m) => m.key === "frontKnee");

    // Reward shot commitment (wider stride & active knee flex for Cover Drive / Pull Shot) alongside form score.
    let commitmentBonus = 0;
    if (shot !== "stance") {
      if (stanceMetric) {
        commitmentBonus += Math.min(20, stanceMetric.value * 8);
      }
      if (kneeMetric && kneeMetric.value < 168) {
        commitmentBonus += Math.min(15, (168 - kneeMetric.value) * 0.4);
      }
    }

    const rank = analysis.score + commitmentBonus;
    if (rank > bestRank) {
      bestRank = rank;
      bestIdx = idx;
    }
  });

  return bestIdx;
}
