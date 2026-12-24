import {
  POSE_LANDMARK,
  type LandmarkPoint,
  type MetricStatus,
  type PoseAnalysis,
} from "@/features/biomechanics";
import type { DrawPoseOptions } from "../types";

const SKELETON_CONNECTIONS: Array<[number, number]> = [
  [POSE_LANDMARK.LEFT_SHOULDER, POSE_LANDMARK.RIGHT_SHOULDER],
  [POSE_LANDMARK.LEFT_SHOULDER, POSE_LANDMARK.LEFT_ELBOW],
  [POSE_LANDMARK.LEFT_ELBOW, POSE_LANDMARK.LEFT_WRIST],
  [POSE_LANDMARK.RIGHT_SHOULDER, POSE_LANDMARK.RIGHT_ELBOW],
  [POSE_LANDMARK.RIGHT_ELBOW, POSE_LANDMARK.RIGHT_WRIST],
  [POSE_LANDMARK.LEFT_SHOULDER, POSE_LANDMARK.LEFT_HIP],
  [POSE_LANDMARK.RIGHT_SHOULDER, POSE_LANDMARK.RIGHT_HIP],
  [POSE_LANDMARK.LEFT_HIP, POSE_LANDMARK.RIGHT_HIP],
  [POSE_LANDMARK.LEFT_HIP, POSE_LANDMARK.LEFT_KNEE],
  [POSE_LANDMARK.LEFT_KNEE, POSE_LANDMARK.LEFT_ANKLE],
  [POSE_LANDMARK.RIGHT_HIP, POSE_LANDMARK.RIGHT_KNEE],
  [POSE_LANDMARK.RIGHT_KNEE, POSE_LANDMARK.RIGHT_ANKLE],
  [POSE_LANDMARK.LEFT_EAR, POSE_LANDMARK.RIGHT_EAR],
];

const KEY_JOINTS = [
  POSE_LANDMARK.NOSE,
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
];

function statusColor(status: MetricStatus | undefined): string {
  switch (status) {
    case "good":
      return "#10b981"; // emerald-500
    case "warning":
      return "#f59e0b"; // amber-500
    case "needs_fix":
      return "#f43f5e"; // rose-500
    default:
      return "#94a3b8"; // slate-400
  }
}

function toPixel(
  pt: LandmarkPoint,
  width: number,
  height: number,
  mirrored: boolean,
): { x: number; y: number } {
  const nx = mirrored ? 1 - pt.x : pt.x;
  return { x: nx * width, y: pt.y * height };
}

function drawPillLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  bgColor: string,
  textColor = "#f8fafc",
) {
  ctx.save();
  ctx.font = "600 12px system-ui, -apple-system, sans-serif";
  const paddingX = 8;
  const metrics = ctx.measureText(text);
  const boxW = metrics.width + paddingX * 2;
  const boxH = 22;

  const clampedX = Math.max(8, Math.min(ctx.canvas.width - boxW - 8, x));
  const clampedY = Math.max(8, Math.min(ctx.canvas.height - boxH - 8, y));

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(clampedX, clampedY, boxW, boxH, 7);
  ctx.fill();

  ctx.fillStyle = textColor;
  ctx.textBaseline = "middle";
  ctx.fillText(text, clampedX + paddingX, clampedY + boxH / 2);
  ctx.restore();
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  color: string,
) {
  const headLen = 11;
  const angle = Math.atan2(toY - fromY, toX - fromX);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";

  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(
    toX - headLen * Math.cos(angle - Math.PI / 6),
    toY - headLen * Math.sin(angle - Math.PI / 6),
  );
  ctx.lineTo(
    toX - headLen * Math.cos(angle + Math.PI / 6),
    toY - headLen * Math.sin(angle + Math.PI / 6),
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawPositioningGuide(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bodyVisible: boolean,
) {
  ctx.save();
  const padX = width * 0.14;
  const padY = height * 0.08;
  const boxW = width - padX * 2;
  const boxH = height - padY * 2;
  const corner = 24;

  ctx.strokeStyle = bodyVisible
    ? "rgba(16, 185, 129, 0.45)"
    : "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash(bodyVisible ? [] : [8, 6]);

  // Top-left corner
  ctx.beginPath();
  ctx.moveTo(padX, padY + corner);
  ctx.lineTo(padX, padY);
  ctx.lineTo(padX + corner, padY);
  // Top-right corner
  ctx.moveTo(padX + boxW - corner, padY);
  ctx.lineTo(padX + boxW, padY);
  ctx.lineTo(padX + boxW, padY + corner);
  // Bottom-left corner
  ctx.moveTo(padX, padY + boxH - corner);
  ctx.lineTo(padX, padY + boxH);
  ctx.lineTo(padX + corner, padY + boxH);
  // Bottom-right corner
  ctx.moveTo(padX + boxW - corner, padY + boxH);
  ctx.lineTo(padX + boxW, padY + boxH);
  ctx.lineTo(padX + boxW, padY + boxH - corner);
  ctx.stroke();

  ctx.restore();
}

export function drawAnnotatedPose(
  ctx: CanvasRenderingContext2D,
  landmarks: LandmarkPoint[],
  analysis: PoseAnalysis,
  options: DrawPoseOptions,
) {
  const {
    width,
    height,
    mirrored = false,
    showTargetGuide = false,
    showAngles = true,
    showCorrectionArrows = false,
  } = options;

  if (landmarks.length < 29) {
    return;
  }

  ctx.save();

  // 1. Optional Dashed Cyan Target Guide (Ghost Ideal Posture on joints needing fixes)
  if (showTargetGuide && analysis.correctionArrows.length > 0) {
    ctx.save();
    ctx.strokeStyle = "rgba(34, 211, 238, 0.9)";
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);

    for (const arrow of analysis.correctionArrows) {
      const joint = landmarks[arrow.jointIndex];
      if (!joint) continue;

      const targetPt = {
        x: Math.max(0.03, Math.min(0.97, joint.x + arrow.dx)),
        y: Math.max(0.03, Math.min(0.97, joint.y + arrow.dy)),
      };
      const targetPx = toPixel(targetPt, width, height, mirrored);

      // Connect adjacent bones to the suggested target joint location
      for (const [aIdx, bIdx] of SKELETON_CONNECTIONS) {
        if (aIdx === arrow.jointIndex || bIdx === arrow.jointIndex) {
          const neighborIdx = aIdx === arrow.jointIndex ? bIdx : aIdx;
          const neighbor = landmarks[neighborIdx];
          if (!neighbor || (neighbor.visibility ?? 1) < 0.4) continue;
          const neighborPx = toPixel(neighbor, width, height, mirrored);
          ctx.beginPath();
          ctx.moveTo(neighborPx.x, neighborPx.y);
          ctx.lineTo(targetPx.x, targetPx.y);
          ctx.stroke();
        }
      }

      // Hollow cyan target ring
      ctx.beginPath();
      ctx.arc(targetPx.x, targetPx.y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Actual Skeleton Bones (color-coded green / amber / red)
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (const [aIdx, bIdx] of SKELETON_CONNECTIONS) {
    const a = landmarks[aIdx];
    const b = landmarks[bIdx];
    if (!a || !b || (a.visibility ?? 1) < 0.35 || (b.visibility ?? 1) < 0.35) {
      continue;
    }

    const aPx = toPixel(a, width, height, mirrored);
    const bPx = toPixel(b, width, height, mirrored);
    const boneStatus =
      analysis.jointStatus[aIdx] === "needs_fix" ||
      analysis.jointStatus[bIdx] === "needs_fix"
        ? "needs_fix"
        : analysis.jointStatus[aIdx] === "warning" ||
            analysis.jointStatus[bIdx] === "warning"
          ? "warning"
          : analysis.jointStatus[aIdx] ?? analysis.jointStatus[bIdx];

    ctx.strokeStyle = statusColor(boneStatus);
    ctx.beginPath();
    ctx.moveTo(aPx.x, aPx.y);
    ctx.lineTo(bPx.x, bPx.y);
    ctx.stroke();
  }

  // 3. Joint Dots
  for (const jIdx of KEY_JOINTS) {
    const pt = landmarks[jIdx];
    if (!pt || (pt.visibility ?? 1) < 0.35) continue;
    const px = toPixel(pt, width, height, mirrored);
    const color = statusColor(analysis.jointStatus[jIdx]);

    ctx.beginPath();
    ctx.fillStyle = "#020617";
    ctx.arc(px.x, px.y, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.arc(px.x, px.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Angle Callout Pills (Front Knee & Lead Elbow)
  if (showAngles && analysis.bodyVisible) {
    const frontKnee = analysis.metrics.find((m) => m.key === "frontKnee");
    const leadElbow = analysis.metrics.find((m) => m.key === "leadElbow");

    if (frontKnee) {
      const kneeIdx = frontKnee.jointIndices[1];
      const pt = landmarks[kneeIdx];
      if (pt) {
        const px = toPixel(pt, width, height, mirrored);
        drawPillLabel(
          ctx,
          `Knee ${Math.round(frontKnee.value)}°`,
          px.x + 12,
          px.y - 12,
          frontKnee.status === "good"
            ? "rgba(6, 78, 59, 0.9)"
            : frontKnee.status === "warning"
              ? "rgba(120, 53, 15, 0.9)"
              : "rgba(136, 19, 55, 0.92)",
        );
      }
    }

    if (leadElbow) {
      const elbowIdx = leadElbow.jointIndices[1];
      const pt = landmarks[elbowIdx];
      if (pt) {
        const px = toPixel(pt, width, height, mirrored);
        drawPillLabel(
          ctx,
          `Elbow ${Math.round(leadElbow.value)}°`,
          px.x + 12,
          px.y - 12,
          leadElbow.status === "good"
            ? "rgba(6, 78, 59, 0.9)"
            : leadElbow.status === "warning"
              ? "rgba(120, 53, 15, 0.9)"
              : "rgba(136, 19, 55, 0.92)",
        );
      }
    }
  }

  // 5. Directional Correction Arrows & Labels
  if (showCorrectionArrows && analysis.correctionArrows.length > 0) {
    for (const arrow of analysis.correctionArrows) {
      const joint = landmarks[arrow.jointIndex];
      if (!joint) continue;

      const startPx = toPixel(joint, width, height, mirrored);
      const dxPx = (mirrored ? -arrow.dx : arrow.dx) * width;
      const dyPx = arrow.dy * height;
      const endX = startPx.x + dxPx;
      const endY = startPx.y + dyPx;

      drawArrow(ctx, startPx.x, startPx.y, endX, endY, "#22d3ee");
      drawPillLabel(
        ctx,
        arrow.label,
        endX + 6,
        endY - 12,
        "rgba(8, 145, 178, 0.95)",
        "#ffffff",
      );
    }
  }

  ctx.restore();
}

export function drawSwingTrail(
  ctx: CanvasRenderingContext2D,
  points: Array<{ x: number; y: number }>,
  width: number,
  height: number,
  mirrored: boolean,
) {
  if (points.length < 2) {
    return;
  }

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const ratio = i / points.length;
    const p1 = toPixel(prev, width, height, mirrored);
    const p2 = toPixel(curr, width, height, mirrored);

    ctx.strokeStyle = `rgba(34, 211, 238, ${(ratio * 0.78).toFixed(2)})`;
    ctx.lineWidth = 2 + ratio * 6;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }

  const tip = points[points.length - 1];
  const tipPx = toPixel(tip, width, height, mirrored);
  ctx.beginPath();
  ctx.fillStyle = "rgba(16, 185, 129, 0.92)";
  ctx.arc(tipPx.x, tipPx.y, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
