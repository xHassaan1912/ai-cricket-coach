# AI Cricket Coach Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (or subagent-driven-development) task-by-task. Each task is implemented on its own dedicated `feat/*` Git branch off `main`, verified, merged into `main`, and pushed to GitHub.

**Goal:** Ship a feature-first Next.js + MediaPipe Pose AI Cricket Batting Coach supporting Live Stand Coaching and 5-Second Clip Capture with an Annotated Visual Correction Image.

**Architecture:** Browser-first React/Next.js App Router app under `src/features/` where pure TypeScript biomechanics evaluates MediaPipe's 33 pose landmarks (mirrored for Right-Handed vs. Left-Handed batsmen), draws color-coded skeletons and target-posture fix overlays on Canvas 2D, speaks throttled cues via Web Speech API, and optionally calls `/api/coach` for Gemini Vision feedback.

**Tech Stack:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, `@mediapipe/tasks-vision`, `lucide-react`, `zod`, `vitest`.

**Spec:** `docs/superpowers/specs/2026-12-25-ai-cricket-coach-design.md`

## Global Constraints
- Follow `AGENTS.md` and `nextjs-react-architect` feature-first folder structure under `src/`.
- One dedicated `feat/*` branch per task; verify (`typecheck`, `lint`, `test`, `build`) before merging to `main` and pushing.
- Zero `any`, zero hardcoded secrets, full loading/error/empty UI states, and upload fallback if webcam is unavailable.

## Review Focus
1. **Left-handed vs. Right-handed landmark mirroring:** Front knee and lead elbow must evaluate Right joints for Left-Handed batsmen and Left joints for Right-Handed batsmen.
2. **Low-visibility / partial-body landmarks:** When landmarks have `visibility < 0.5` or are missing, scoring must gracefully report "Step back so full body is visible" instead of returning `NaN`.
3. **Webcam permission denied / HTTP context:** UI must show a clear recovery message and seamlessly allow Photo/Video Upload analysis.
4. **Empty or zero-pose 5-second clip:** If no valid person is detected during the 5-second capture, the report view must show an actionable retry state instead of crashing on undefined frames.
5. **Optional Gemini API missing key or network error:** `/api/coach` must validate inputs with Zod and return a clean non-crashing message while the local biomechanics coach keeps working 100%.

---

### Task 1 (`feat/biomechanics-engine`): Biomechanics Angle Math, Shot Rules & Peak Frame Picker

**Files:**
- Create: `src/features/biomechanics/types.ts`
- Create: `src/features/biomechanics/lib/angles.ts`
- Create: `src/features/biomechanics/lib/shot-rules.ts`
- Create: `src/features/biomechanics/lib/analyzer.ts`
- Create: `src/features/biomechanics/lib/analyzer.test.ts`
- Modify: `src/features/biomechanics/index.ts`

**Interfaces:**
- Produces:
  - `calculateAngleDegrees(a: LandmarkPoint, b: LandmarkPoint, c: LandmarkPoint): number`
  - `SHOT_DEFINITIONS: Record<ShotType, ShotDefinition>`
  - `analyzePose(landmarks: LandmarkPoint[], shot: ShotType, handedness: Handedness): PoseAnalysis`
  - `selectPeakFrameIndex(frames: CapturedFrame[], shot: ShotType, handedness: Handedness): number`

- [ ] **Step 1:** Create branch `feat/biomechanics-engine` from `main`.
- [ ] **Step 2:** Write failing Vitest unit tests in `src/features/biomechanics/lib/analyzer.test.ts` covering:
  - 90° and 180° angle calculation precision.
  - Right-handed vs. Left-handed front-knee & lead-elbow mirroring.
  - Low-visibility landmarks returning `bodyVisible: false` without `NaN`.
  - Ideal Cover Drive scoring >= 85 and straight-leg Cover Drive flagging `frontKnee` as `needs_fix` with directional vector.
  - `selectPeakFrameIndex` returning the highest-scoring / peak-extension valid frame and `-1` on empty/invisible clip.
- [ ] **Step 3:** Run `npm test` and confirm tests fail.
- [ ] **Step 4:** Implement `types.ts`, `angles.ts`, `shot-rules.ts`, `analyzer.ts`, and barrel `index.ts`.
- [ ] **Step 5:** Run `npm test && npm run typecheck && npm run lint && npm run build`.
- [ ] **Step 6:** Commit, push `feat/biomechanics-engine`, merge to `main`, push `main`.

---

### Task 2 (`feat/session-setup-ui`): Shared UI Primitives, Shell & Cricket Context Selector

**Files:**
- Create: `src/components/ui/Button.tsx`
- Create: `src/components/ui/Badge.tsx`
- Create: `src/components/ui/Card.tsx`
- Create: `src/components/layout/Header.tsx`
- Create: `src/features/session-setup/types.ts`
- Create: `src/features/session-setup/components/SessionSetupBar.tsx`
- Create: `src/features/session-setup/components/IdealFormGuide.tsx`
- Modify: `src/features/session-setup/index.ts`

**Interfaces:**
- Consumes: `SHOT_DEFINITIONS` from `@/features/biomechanics`
- Produces: `SessionConfig`, `SessionSetupBar`, `IdealFormGuide`

- [ ] **Step 1:** Create branch `feat/session-setup-ui` from `main`.
- [ ] **Step 2:** Implement reusable UI primitives (`Button`, `Badge`, `Card`) and responsive sports dark-theme `Header`.
- [ ] **Step 3:** Implement `SessionSetupBar` (`Cricket` active + `Badminton`/`Bowling` coming soon, `Batsman` role, `Right-Handed` / `Left-Handed` toggle, and `Batting Stance` / `Cover Drive` / `Pull Shot` selector) + `IdealFormGuide` checklist card.
- [ ] **Step 4:** Run `npm run typecheck && npm run lint && npm test && npm run build`.
- [ ] **Step 5:** Commit, push `feat/session-setup-ui`, merge to `main`, push `main`.

---

### Task 3 (`feat/pose-tracker-camera`): MediaPipe Pose Landmarker, Live Camera & Skeleton Overlay

**Files:**
- Create: `src/features/pose-tracker/types.ts`
- Create: `src/features/pose-tracker/lib/mediapipe.ts`
- Create: `src/features/pose-tracker/lib/skeleton-renderer.ts`
- Create: `src/features/pose-tracker/hooks/usePoseTracker.ts`
- Create: `src/features/pose-tracker/components/LiveCameraStage.tsx`
- Modify: `src/features/pose-tracker/index.ts`

**Interfaces:**
- Consumes: `analyzePose`, `PoseAnalysis` from `@/features/biomechanics`; `SessionConfig` from `@/features/session-setup`
- Produces: `usePoseTracker`, `LiveCameraStage`, `drawAnnotatedPose`

- [ ] **Step 1:** Create branch `feat/pose-tracker-camera` from `main`.
- [ ] **Step 2:** Implement singleton browser loader for `@mediapipe/tasks-vision` `PoseLandmarker` (with loading & error recovery states, supporting both `VIDEO` and `IMAGE` modes).
- [ ] **Step 3:** Implement `drawAnnotatedPose` Canvas 2D renderer: color-coded green/red joints & bones, on-canvas angle badges, positioning guide silhouette, and optional dashed cyan target overlay + directional correction arrows.
- [ ] **Step 4:** Implement `usePoseTracker` hook (webcam stream, mirror toggle, FPS-throttled pose loop, photo/video upload analyzer) and `LiveCameraStage` UI with explicit permission-error + upload fallback.
- [ ] **Step 5:** Run `npm run typecheck && npm run lint && npm test && npm run build`.
- [ ] **Step 6:** Commit, push `feat/pose-tracker-camera`, merge to `main`, push `main`.

---

### Task 4 (`feat/clip-capture-report`): 5-Second Auto-Clip Recorder & Annotated Correction Image Report

**Files:**
- Create: `src/features/clip-report/types.ts`
- Create: `src/features/clip-report/hooks/useClipRecorder.ts`
- Create: `src/features/clip-report/lib/export-report.ts`
- Create: `src/features/clip-report/components/ClipReportModal.tsx`
- Modify: `src/features/clip-report/index.ts`

**Interfaces:**
- Consumes: `selectPeakFrameIndex`, `PoseAnalysis` from `@/features/biomechanics`; `drawAnnotatedPose` from `@/features/pose-tracker`
- Produces: `useClipRecorder`, `ClipReportModal`

- [ ] **Step 1:** Create branch `feat/clip-capture-report` from `main`.
- [ ] **Step 2:** Implement `useClipRecorder` (3-2-1 countdown + 5-second capture at ~6–8 FPS capturing downscaled image snapshots + pose landmarks + `PoseAnalysis`).
- [ ] **Step 3:** Implement `ClipReportModal` displaying the auto-selected peak frame with full **Annotated Correction Image** (red/green skeleton, dashed target posture, directional fix arrows, angle callouts), frame scrubber slider, toggle for target overlay, 4-metric breakdown, plain-English fix steps, and **Download Annotated PNG** button. Handle empty/no-person clips cleanly.
- [ ] **Step 4:** Run `npm run typecheck && npm run lint && npm test && npm run build`.
- [ ] **Step 5:** Commit, push `feat/clip-capture-report`, merge to `main`, push `main`.

---

### Task 5 (`feat/voice-and-ai-coach`): Voice Coach, Optional Gemini Vision Endpoint & Workspace Assembly

**Files:**
- Create: `src/features/voice-coach/types.ts`
- Create: `src/features/voice-coach/hooks/useVoiceCoach.ts`
- Create: `src/features/voice-coach/api/requestDeepCoach.ts`
- Create: `src/features/voice-coach/components/CoachWorkspace.tsx`
- Modify: `src/features/voice-coach/index.ts`
- Modify: `src/app/api/coach/route.ts`
- Modify: `src/app/page.tsx`

**Interfaces:**
- Consumes: All feature barrels (`session-setup`, `pose-tracker`, `biomechanics`, `clip-report`)
- Produces: Complete end-to-end `CoachWorkspace` rendered by thin `src/app/page.tsx` + Zod-validated `POST /api/coach`.

- [ ] **Step 1:** Create branch `feat/voice-and-ai-coach` from `main`.
- [ ] **Step 2:** Implement `useVoiceCoach` (Web Speech API with mute toggle + 4-second cooldown + countdown speech).
- [ ] **Step 3:** Implement Zod-validated `POST /api/coach` calling Gemini Vision API when key is provided via env or request header, returning graceful fallback if unconfigured.
- [ ] **Step 4:** Assemble `CoachWorkspace` uniting Live Stand Coach, 5s Shot Recorder, Photo/Video Upload, Visual Correction Report, Voice Coach, and optional Deep AI Coach card; wire thin `src/app/page.tsx`.
- [ ] **Step 5:** Run full quality gate: `npm run typecheck && npm run lint && npm test && npm run build`.
- [ ] **Step 6:** Commit, push `feat/voice-and-ai-coach`, merge to `main`, push `main`.
