# AI Cricket Coach — Design Specification

**Date:** 2026-12-25  
**Status:** Approved  
**Target Build Window:** 1-Hour Hackathon MVP  

## 1. Intent & Why
Build an impressive, reliable, zero-lag AI sports coaching web app for a hackathon demo. A player sets their phone or laptop on a stand, steps into frame, selects their cricket batting context, and receives immediate visual + voice biomechanics coaching—plus an annotated frozen-frame correction image showing *exactly* how to fix their form.

## 2. Scope, Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Guided selection (`Cricket` → `Batsman` → `Right-Handed | Left-Handed` → `Batting Stance | Cover Drive | Pull Shot`) so the analysis engine solves one focused task accurately.
  - Real-time browser pose tracking (33 landmarks via `@mediapipe/tasks-vision`) with color-coded skeleton overlay (green = in target range, red = needs correction).
  - Handedness-aware biomechanics scoring (`0–100`) across 4 core metrics per shot: **Front Knee Bend**, **Lead Elbow Angle**, **Head Level / Balance**, and **Stance Base Width**.
  - **5-Second Auto-Clip Capture** (with 3-2-1 voice countdown) that automatically extracts the peak shot frame, allows scrubbing across captured frames, and renders an **Annotated Correction Image** (actual red/green skeleton + dashed cyan target guide + directional fix arrows + angle badges + PNG download).
  - **Voice Coach** via browser Web Speech API (toggleable, rate-limited so it doesn't spam).
  - **Safe Demo Fallback:** Upload a photo or video file to run the exact same pose & report pipeline without a live camera.
  - **Optional Deep AI Coach:** Optional Gemini Vision API endpoint (`/api/coach`) when a user provides a key, without breaking key-free offline/browser usage.
- **Non-Goals:**
  - Multi-sport biomechanics engines (Badminton / Bowling appear as disabled "Coming Soon" badges only).
  - 60-second video processing or cloud video storage/databases.
  - Bat/ball object detection (MediaPipe tracks human body posture only; optional Gemini Vision may comment on bat position in the snapshot).
- **Anti-Goals:**
  - Sending live camera frames continuously to an LLM (causes multi-second lag and rate limits).
  - Blocking the demo when webcam permission fails or no API key is configured.

## 3. Constraints
- **Platform:** Modern desktop & mobile browsers over `localhost` or `HTTPS`.
- **Framework:** Next.js App Router + React + TypeScript + Tailwind CSS following `nextjs-react-architect` feature-first architecture under `src/`.
- **Git Workflow:** Push initial skeleton + docs on `main`; implement every feature on its own `feat/*` branch, verify, merge to `main`, and push.
- **Type Safety:** Strict TypeScript (`strict: true`, no `any`), Zod validation on API route boundaries.

## 4. Approaches Considered
1. **100% Browser Web App (MediaPipe Pose + Biomechanics Engine + Web Speech) + Optional Gemini Snapshot Route (Selected):** Zero latency live tracking, works with no API keys, instant annotated correction image on Canvas 2D, optional Gemini upgrade for deeper text feedback.
2. **Always-On Hybrid (MediaPipe + Required Gemini Vision):** Stronger natural language bat commentary, but hard-depends on API key and network during hackathon demo.
3. **Pure Vision LLM Snapshot Only:** Rejected because it loses live skeleton tracking and real-time coaching wow-factor.

## 5. Architecture & Module Contracts
- `src/features/biomechanics`: Pure, side-effect-free TypeScript functions computing joint angles, mirroring landmarks for Left-Handed vs Right-Handed batsmen, scoring each shot against target ranges, generating actionable tips + correction arrow vectors, and selecting the peak frame from a recorded clip.
- `src/features/session-setup`: Context selector UI + state for `Sport`, `Role`, `Handedness`, and `ShotType` plus ideal-form reference card.
- `src/features/pose-tracker`: Client-side `@mediapipe/tasks-vision` `PoseLandmarker` loader, webcam stream hook, file upload fallback (image/video), and real-time Canvas 2D skeleton renderer.
- `src/features/clip-report`: 3-2-1 countdown + 5-second frame/landmark recorder, frame scrubber, high-resolution **Annotated Correction Image** Canvas renderer (red/green skeleton + dashed cyan target + directional fix arrows + angle badges), and PNG download.
- `src/features/voice-coach`: Throttled Web Speech API narrator + optional client caller to `POST /api/coach` (Gemini Vision).
- `src/app/api/coach/route.ts`: Thin Zod-validated Next.js Route Handler forwarding optional snapshot + angle summary to Gemini API if configured/provided.

## 6. Verification Plan
- Unit tests (`vitest`) for all biomechanics angle math, R/L handedness mirroring, shot scoring edge cases, and peak-frame selection.
- Static checks: `npm run typecheck`, `npm run lint`, and production `npm run build` on every feature branch before merging to `main`.
