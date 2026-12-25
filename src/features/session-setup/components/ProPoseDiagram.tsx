import type { Handedness, ShotType } from "@/types";

export interface ProPoseDiagramProps {
  shot: ShotType;
  handedness: Handedness;
}

interface PoseSpec {
  head: [number, number];
  neck: [number, number];
  leadShoulder: [number, number];
  backShoulder: [number, number];
  leadElbow: [number, number];
  leadWrist: [number, number];
  backElbow: [number, number];
  backWrist: [number, number];
  hip: [number, number];
  leadKnee: [number, number];
  leadAnkle: [number, number];
  backKnee: [number, number];
  backAnkle: [number, number];
  batTip: [number, number];
  isBadminton?: boolean;
  kneeLabel: string;
  elbowLabel: string;
  plumbX: number;
}

const POSE_SPECS: Record<ShotType, PoseSpec> = {
  stance: {
    head: [118, 36],
    neck: [118, 52],
    leadShoulder: [104, 58],
    backShoulder: [132, 60],
    leadElbow: [94, 82],
    leadWrist: [108, 102],
    backElbow: [140, 84],
    backWrist: [114, 104],
    hip: [120, 104],
    leadKnee: [102, 134],
    leadAnkle: [98, 166],
    backKnee: [138, 134],
    backAnkle: [142, 166],
    batTip: [124, 164],
    kneeLabel: "155°–170°",
    elbowLabel: "Relaxed",
    plumbX: 118,
  },
  cover_drive: {
    head: [96, 44],
    neck: [102, 58],
    leadShoulder: [88, 62],
    backShoulder: [118, 66],
    leadElbow: [74, 80],
    leadWrist: [86, 106],
    backElbow: [116, 90],
    backWrist: [92, 108],
    hip: [116, 102],
    leadKnee: [82, 128],
    leadAnkle: [88, 166],
    backKnee: [144, 136],
    backAnkle: [164, 166],
    batTip: [66, 158],
    kneeLabel: "125°–152°",
    elbowLabel: "High Lead",
    plumbX: 90,
  },
  pull_shot: {
    head: [128, 38],
    neck: [126, 54],
    leadShoulder: [108, 58],
    backShoulder: [142, 62],
    leadElbow: [88, 56],
    leadWrist: [102, 72],
    backElbow: [152, 76],
    backWrist: [110, 74],
    hip: [124, 102],
    leadKnee: [96, 134],
    leadAnkle: [84, 166],
    backKnee: [146, 130],
    backAnkle: [154, 166],
    batTip: [44, 70],
    kneeLabel: "135°–165°",
    elbowLabel: "Compact Pull",
    plumbX: 132,
  },
  badminton_smash: {
    head: [114, 44],
    neck: [116, 58],
    leadShoulder: [100, 62],
    backShoulder: [132, 64],
    // Non-racket pointing arm (left arm for RH)
    leadElbow: [82, 46],
    leadWrist: [70, 26],
    // Racket smash arm cocked high behind shoulder (right arm for RH)
    backElbow: [152, 52],
    backWrist: [148, 28],
    hip: [120, 106],
    leadKnee: [96, 134],
    leadAnkle: [86, 166],
    backKnee: [146, 136],
    backAnkle: [160, 166],
    batTip: [176, 14],
    isBadminton: true,
    kneeLabel: "130°–160°",
    elbowLabel: "Trophy 75°–125°",
    plumbX: 118,
  },
};

export function ProPoseDiagram({ shot, handedness }: ProPoseDiagramProps) {
  const spec = POSE_SPECS[shot];
  const isLefty = handedness === "left";
  const mx = (x: number) => (isLefty ? 240 - x : x);

  const headX = mx(spec.head[0]);
  const kneeX = mx(spec.leadKnee[0]);
  const elbowX = mx(spec.isBadminton ? spec.backElbow[0] : spec.leadElbow[0]);
  const elbowY = spec.isBadminton ? spec.backElbow[1] : spec.leadElbow[1];
  const plumbX = mx(spec.plumbX);

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-800/90 bg-slate-950/90 p-2">
      <div className="mb-1 flex items-center justify-between px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        <span>Pro Target Blueprint</span>
        <span className="text-cyan-300">
          {isLefty ? "Mirrored: Left-Handed" : "Right-Handed"}
        </span>
      </div>

      <svg
        viewBox="0 0 240 185"
        className="h-44 w-full"
        role="img"
        aria-label={`Ideal ${shot.replace("_", " ")} reference posture for a ${handedness}-handed player`}
      >
        <defs>
          <radialGradient id="poseGlow" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="rgba(16, 185, 129, 0.16)" />
            <stop offset="100%" stopColor="rgba(2, 6, 23, 0)" />
          </radialGradient>
        </defs>

        <rect x="0" y="0" width="240" height="185" fill="url(#poseGlow)" />

        {/* Ground Line */}
        <line
          x1="20"
          y1="168"
          x2="220"
          y2="168"
          stroke="rgba(148, 163, 184, 0.25)"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />

        {/* Head-to-Base Plumb Alignment Line */}
        <line
          x1={plumbX}
          y1="24"
          x2={plumbX}
          y2="168"
          stroke="rgba(34, 211, 238, 0.35)"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />

        {/* Skeleton & Equipment Group (mirrored cleanly for Left-Handed) */}
        <g transform={isLefty ? "translate(240 0) scale(-1 1)" : undefined}>
          {/* Bat or Badminton Racket */}
          {spec.isBadminton ? (
            <>
              <line
                x1={spec.backWrist[0]}
                y1={spec.backWrist[1]}
                x2={spec.batTip[0]}
                y2={spec.batTip[1]}
                stroke="#f59e0b"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <ellipse
                cx={spec.batTip[0] + 5}
                cy={spec.batTip[1] - 2}
                rx="10"
                ry="7"
                transform={`rotate(-25 ${spec.batTip[0] + 5} ${spec.batTip[1] - 2})`}
                fill="rgba(245, 158, 11, 0.14)"
                stroke="#f59e0b"
                strokeWidth="2.2"
              />
            </>
          ) : (
            <line
              x1={spec.leadWrist[0]}
              y1={spec.leadWrist[1]}
              x2={spec.batTip[0]}
              y2={spec.batTip[1]}
              stroke="#f59e0b"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.88"
            />
          )}

          {/* Back Leg */}
          <polyline
            points={`${spec.hip[0]},${spec.hip[1]} ${spec.backKnee[0]},${spec.backKnee[1]} ${spec.backAnkle[0]},${spec.backAnkle[1]}`}
            fill="none"
            stroke="#64748b"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Lead Leg (Highlighted Emerald) */}
          <polyline
            points={`${spec.hip[0]},${spec.hip[1]} ${spec.leadKnee[0]},${spec.leadKnee[1]} ${spec.leadAnkle[0]},${spec.leadAnkle[1]}`}
            fill="none"
            stroke="#10b981"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Torso */}
          <line
            x1={spec.neck[0]}
            y1={spec.neck[1]}
            x2={spec.hip[0]}
            y2={spec.hip[1]}
            stroke="#e2e8f0"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <line
            x1={spec.leadShoulder[0]}
            y1={spec.leadShoulder[1]}
            x2={spec.backShoulder[0]}
            y2={spec.backShoulder[1]}
            stroke="#cbd5e1"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* Back Arm */}
          <polyline
            points={`${spec.backShoulder[0]},${spec.backShoulder[1]} ${spec.backElbow[0]},${spec.backElbow[1]} ${spec.backWrist[0]},${spec.backWrist[1]}`}
            fill="none"
            stroke={spec.isBadminton ? "#22d3ee" : "#94a3b8"}
            strokeWidth={spec.isBadminton ? "4" : "3.5"}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Lead Arm */}
          <polyline
            points={`${spec.leadShoulder[0]},${spec.leadShoulder[1]} ${spec.leadElbow[0]},${spec.leadElbow[1]} ${spec.leadWrist[0]},${spec.leadWrist[1]}`}
            fill="none"
            stroke={spec.isBadminton ? "#94a3b8" : "#22d3ee"}
            strokeWidth={spec.isBadminton ? "3.5" : "4"}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Head */}
          <circle
            cx={spec.head[0]}
            cy={spec.head[1]}
            r="11"
            fill="#0f172a"
            stroke="#10b981"
            strokeWidth="2.5"
          />

          {/* Key Target Joint Rings */}
          <circle
            cx={spec.leadKnee[0]}
            cy={spec.leadKnee[1]}
            r="6"
            fill="#10b981"
            fillOpacity="0.25"
            stroke="#10b981"
            strokeWidth="2"
          />
          <circle
            cx={spec.isBadminton ? spec.backElbow[0] : spec.leadElbow[0]}
            cy={spec.isBadminton ? spec.backElbow[1] : spec.leadElbow[1]}
            r="5.5"
            fill="#22d3ee"
            fillOpacity="0.25"
            stroke="#22d3ee"
            strokeWidth="2"
          />
        </g>

        {/* Crisp Readable Callouts (Never Mirrored) */}
        <g fontSize="9.5" fontWeight="600" fontFamily="system-ui, sans-serif">
          <rect
            x={Math.max(4, Math.min(168, headX + (isLefty ? -74 : 16)))}
            y="18"
            width="68"
            height="17"
            rx="5"
            fill="rgba(6, 78, 59, 0.9)"
          />
          <text
            x={Math.max(4, Math.min(168, headX + (isLefty ? -74 : 16))) + 34}
            y="29.5"
            textAnchor="middle"
            fill="#a7f3d0"
          >
            Eyes Level
          </text>

          <rect
            x={Math.max(4, Math.min(154, elbowX + (isLefty ? 10 : -82)))}
            y={Math.max(40, elbowY - 12)}
            width="82"
            height="17"
            rx="5"
            fill="rgba(8, 145, 178, 0.9)"
          />
          <text
            x={Math.max(4, Math.min(154, elbowX + (isLefty ? 10 : -82))) + 41}
            y={Math.max(40, elbowY - 12) + 11.5}
            textAnchor="middle"
            fill="#ecfeff"
          >
            {spec.elbowLabel}
          </text>

          <rect
            x={Math.max(4, Math.min(162, kneeX + (isLefty ? 12 : -82)))}
            y={spec.leadKnee[1] - 6}
            width="74"
            height="17"
            rx="5"
            fill="rgba(6, 78, 59, 0.92)"
          />
          <text
            x={Math.max(4, Math.min(162, kneeX + (isLefty ? 12 : -82))) + 37}
            y={spec.leadKnee[1] + 5.5}
            textAnchor="middle"
            fill="#d1fae5"
          >
            {spec.kneeLabel}
          </text>
        </g>
      </svg>
    </div>
  );
}
