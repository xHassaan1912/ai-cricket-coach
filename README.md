# AI Cricket Coach

A real-time, browser-based **AI Cricket Batting Coach** designed for tripod/phone-stand practice and rapid hackathon demos.

## Features
- **Focused Coaching Context:** `Cricket` → `Batsman` → `Right-Handed / Left-Handed` (auto-mirrors front/back leg & lead-arm biomechanics) → `Batting Stance` | `Cover Drive` | `Pull Shot`.
- **Live Stand Coach:** Real-time browser pose tracking via **MediaPipe Pose Landmarker** with green/red joint feedback, live form score (`0–100`), and **Web Speech API Voice Coach**.
- **5-Second Shot Capture & Visual Fix Image:** 3-2-1 voice countdown, natural-speed 5s recording, automatic peak-frame selection with timeline scrubber, and an **Annotated Correction Image** showing measured joint angles, dashed ideal target posture, and directional fix arrows.
- **Safe Demo Fallback:** Upload a photo or short video clip when camera space or lighting is limited.
- **Optional Deep AI Coach:** Plug in an optional Gemini API key to generate natural-language coaching commentary on bat alignment and posture.

## Project Structure
Follows a feature-first Next.js App Router architecture (see [AGENTS.md](./AGENTS.md)).

```text
src/
├── app/                # Next.js App Router (layout, thin page, optional /api/coach route)
├── features/
│   ├── session-setup/  # Sport, Role, Handedness, Shot selector
│   ├── pose-tracker/   # MediaPipe Pose Landmarker, webcam & skeleton overlay
│   ├── biomechanics/   # Joint angle math, R/L mirroring, shot rules, peak frame picker
│   ├── clip-report/    # 5s recorder, frame scrubber, annotated correction image & export
│   └── voice-coach/    # Web Speech voice feedback + optional Gemini deep coach client
├── components/         # Shared UI primitives & layout shell
├── hooks/              # Shared generic hooks
├── lib/                # Env & utility helpers
└── types/              # Shared TypeScript contracts
```

## Getting Started
```bash
npm install
npm run dev
```

## Verification Commands
```bash
npm run typecheck
npm run lint
npm test
npm run build
```
