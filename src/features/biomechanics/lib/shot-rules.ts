import type { ShotType } from "@/types";
import type { ShotDefinition } from "../types";

export const SHOT_DEFINITIONS: Record<ShotType, ShotDefinition> = {
  stance: {
    id: "stance",
    title: "Batting Stance",
    subtitle: "Balanced, athletic setup before the bowler releases",
    cameraGuide: "Stand 6–8 ft back, side-on or front-quarter view with head-to-toe visible.",
    checklist: [
      "Soft athletic knee flex (150°–172°) — never locked stiff",
      "Eyes level and still (tilt under 10°)",
      "Lead elbow relaxed near hip line (95°–140°)",
      "Feet slightly wider than shoulder width (1.0x–1.55x)",
    ],
    targets: {
      frontKnee: {
        min: 150,
        max: 172,
        tolerance: 10,
        unit: "deg",
        label: "Front Knee Flex",
      },
      leadElbow: {
        min: 95,
        max: 140,
        tolerance: 15,
        unit: "deg",
        label: "Lead Elbow",
      },
      headLevel: {
        min: 0,
        max: 10,
        tolerance: 6,
        unit: "deg",
        label: "Head Level Tilt",
      },
      stanceBase: {
        min: 1.0,
        max: 1.55,
        tolerance: 0.25,
        unit: "ratio",
        label: "Stance Width",
      },
    },
  },
  cover_drive: {
    id: "cover_drive",
    title: "Cover Drive",
    subtitle: "Stride into the pitch of the ball with high lead elbow",
    cameraGuide: "Stand 7–8 ft back, front-three-quarter angle so your front stride stays in frame.",
    checklist: [
      "Decisive front knee bend into the drive (125°–152°)",
      "High, extended lead elbow guiding bat path (120°–158°)",
      "Head still and level over front knee (tilt under 12°)",
      "Wide, stable forward stride base (1.45x–2.35x shoulder width)",
    ],
    targets: {
      frontKnee: {
        min: 125,
        max: 152,
        tolerance: 12,
        unit: "deg",
        label: "Front Knee Bend",
      },
      leadElbow: {
        min: 120,
        max: 158,
        tolerance: 14,
        unit: "deg",
        label: "Lead Elbow Height",
      },
      headLevel: {
        min: 0,
        max: 12,
        tolerance: 7,
        unit: "deg",
        label: "Head Stability",
      },
      stanceBase: {
        min: 1.45,
        max: 2.35,
        tolerance: 0.3,
        unit: "ratio",
        label: "Stride Base",
      },
    },
  },
  pull_shot: {
    id: "pull_shot",
    title: "Pull Shot",
    subtitle: "Weight back, swivel hips, high horizontal bat swing",
    cameraGuide: "Stand 7–8 ft back, facing the camera slightly side-on to track back-foot transfer.",
    checklist: [
      "Athletic front knee brace as weight transfers back (135°–165°)",
      "Compact, strong lead elbow pulling across (80°–132°)",
      "Head eyes-level tracking short ball (tilt under 14°)",
      "Strong wide rotational base (1.35x–2.20x shoulder width)",
    ],
    targets: {
      frontKnee: {
        min: 135,
        max: 165,
        tolerance: 12,
        unit: "deg",
        label: "Front Knee Brace",
      },
      leadElbow: {
        min: 80,
        max: 132,
        tolerance: 15,
        unit: "deg",
        label: "Lead Elbow Pull",
      },
      headLevel: {
        min: 0,
        max: 14,
        tolerance: 7,
        unit: "deg",
        label: "Head Level",
      },
      stanceBase: {
        min: 1.35,
        max: 2.2,
        tolerance: 0.3,
        unit: "ratio",
        label: "Rotational Base",
      },
    },
  },
  badminton_smash: {
    id: "badminton_smash",
    title: "Overhead Smash Ready",
    subtitle: "Side-on trophy load, racket elbow cocked high, athletic lunge base",
    cameraGuide:
      "Stand 7–8 ft back, side-on so your raised racket arm and split-step legs stay fully visible.",
    checklist: [
      "Athletic front knee load (130°–160°) ready to explode into the smash",
      "Racket elbow cocked high in trophy position (75°–125°)",
      "Head stable tracking the shuttlecock overhead (tilt under 16°)",
      "Wide side-on launch base (1.35x–2.25x shoulder width)",
    ],
    targets: {
      frontKnee: {
        min: 130,
        max: 160,
        tolerance: 12,
        unit: "deg",
        label: "Lead Knee Load",
      },
      leadElbow: {
        min: 75,
        max: 125,
        tolerance: 15,
        unit: "deg",
        label: "Racket Elbow",
      },
      headLevel: {
        min: 0,
        max: 16,
        tolerance: 8,
        unit: "deg",
        label: "Head Tracking",
      },
      stanceBase: {
        min: 1.35,
        max: 2.25,
        tolerance: 0.3,
        unit: "ratio",
        label: "Launch Base",
      },
    },
  },
};
