import type { ShotType } from "@/types";
import type { ShotDefinition } from "../types";

export const SHOT_DEFINITIONS: Record<ShotType, ShotDefinition> = {
  stance: {
    id: "stance",
    title: "Batting Stance",
    subtitle: "Balanced, athletic setup before the bowler releases",
    cameraGuide:
      "Stand 6–8 ft back, side-on or front-quarter view with head-to-toe fully inside the frame.",
    checklist: [
      "Soft athletic knee flex (150°–170°) — never locked stiff",
      "Eyes level and still (tilt under 9°)",
      "Lead elbow relaxed near hip line (95°–138°)",
      "Balanced feet wider than shoulders (1.05x–1.55x horizontal base)",
      "Balanced upright athletic posture (torso lean 3°–20°)",
    ],
    targets: {
      frontKnee: {
        min: 150,
        max: 170,
        tolerance: 10,
        unit: "deg",
        label: "Front Knee Flex",
      },
      leadElbow: {
        min: 95,
        max: 138,
        tolerance: 14,
        unit: "deg",
        label: "Lead Elbow",
      },
      headLevel: {
        min: 0,
        max: 9,
        tolerance: 5,
        unit: "deg",
        label: "Head Level Tilt",
      },
      stanceBase: {
        min: 1.05,
        max: 1.55,
        tolerance: 0.22,
        unit: "ratio",
        label: "Stance Width",
      },
      torsoLean: {
        min: 3,
        max: 20,
        tolerance: 8,
        unit: "deg",
        label: "Torso Balance",
      },
    },
  },
  cover_drive: {
    id: "cover_drive",
    title: "Cover Drive",
    subtitle: "Stride into the pitch of the ball with high lead elbow",
    cameraGuide:
      "Stand 7–8 ft back, front-three-quarter angle so both feet and your front stride stay inside the frame.",
    checklist: [
      "Decisive front knee bend into the drive (122°–148°)",
      "High, controlled lead elbow guiding bat path (118°–154°)",
      "Head still and level over front knee (tilt under 10°)",
      "Wide, committed forward stride base (1.50x–2.35x horizontal width)",
      "Athletic forward weight transfer (torso lean 8°–26°)",
    ],
    targets: {
      frontKnee: {
        min: 122,
        max: 148,
        tolerance: 10,
        unit: "deg",
        label: "Front Knee Bend",
      },
      leadElbow: {
        min: 118,
        max: 154,
        tolerance: 12,
        unit: "deg",
        label: "Lead Elbow Height",
      },
      headLevel: {
        min: 0,
        max: 10,
        tolerance: 5,
        unit: "deg",
        label: "Head Stability",
      },
      stanceBase: {
        min: 1.5,
        max: 2.35,
        tolerance: 0.25,
        unit: "ratio",
        label: "Stride Base",
      },
      torsoLean: {
        min: 8,
        max: 26,
        tolerance: 7,
        unit: "deg",
        label: "Forward Lean",
      },
    },
  },
  pull_shot: {
    id: "pull_shot",
    title: "Pull Shot",
    subtitle: "Weight back, swivel hips, high horizontal bat swing",
    cameraGuide:
      "Stand 7–8 ft back, facing the camera slightly side-on to track back-foot transfer.",
    checklist: [
      "Athletic front knee brace as weight transfers back (135°–162°)",
      "Compact, strong lead elbow pulling across (80°–128°)",
      "Head eyes-level tracking short ball (tilt under 12°)",
      "Strong wide rotational base (1.40x–2.20x horizontal width)",
      "Controlled rotational posture (torso lean 6°–26°)",
    ],
    targets: {
      frontKnee: {
        min: 135,
        max: 162,
        tolerance: 10,
        unit: "deg",
        label: "Front Knee Brace",
      },
      leadElbow: {
        min: 80,
        max: 128,
        tolerance: 14,
        unit: "deg",
        label: "Lead Elbow Pull",
      },
      headLevel: {
        min: 0,
        max: 12,
        tolerance: 6,
        unit: "deg",
        label: "Head Level",
      },
      stanceBase: {
        min: 1.4,
        max: 2.2,
        tolerance: 0.25,
        unit: "ratio",
        label: "Rotational Base",
      },
      torsoLean: {
        min: 6,
        max: 26,
        tolerance: 8,
        unit: "deg",
        label: "Torso Control",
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
      "Athletic front knee load (128°–158°) ready to explode into the smash",
      "Racket elbow cocked high in trophy position (75°–122°)",
      "Head stable tracking the shuttlecock overhead (tilt under 14°)",
      "Wide side-on launch base (1.40x–2.25x horizontal width)",
      "Dynamic side-on arch/load (torso lean 6°–26°)",
    ],
    targets: {
      frontKnee: {
        min: 128,
        max: 158,
        tolerance: 10,
        unit: "deg",
        label: "Lead Knee Load",
      },
      leadElbow: {
        min: 75,
        max: 122,
        tolerance: 14,
        unit: "deg",
        label: "Racket Elbow",
      },
      headLevel: {
        min: 0,
        max: 14,
        tolerance: 6,
        unit: "deg",
        label: "Head Tracking",
      },
      stanceBase: {
        min: 1.4,
        max: 2.25,
        tolerance: 0.25,
        unit: "ratio",
        label: "Launch Base",
      },
      torsoLean: {
        min: 6,
        max: 26,
        tolerance: 8,
        unit: "deg",
        label: "Smash Load",
      },
    },
  },
};
