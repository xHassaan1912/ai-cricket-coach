# AGENTS.md — AI Cricket Coach

This file defines the mandatory engineering, architecture, and Git workflow rules for every human and AI contributor working in this repository.

## 1. Project Overview
**AI Cricket Coach** is a browser-first, real-time sports posture & biomechanics coaching web app built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, and **MediaPipe Pose Landmarker**.
- **Focused Scope:** `Sport (Cricket)` → `Role (Batsman)` → `Handedness (Right-Handed / Left-Handed)` → `Shot (Batting Stance | Cover Drive | Pull Shot)`.
- **Dual Modes:** Live Stand Coach (30 FPS skeleton + live form score + voice cues) and 5-Second Clip Capture & Annotated Correction Image Report (with Upload Photo/Video fallback).

## 2. Mandatory Git & Branching Workflow
1. **`main` stays clean and deployable.** Never build new features directly on `main` after the initial scaffold commit.
2. **One branch per feature:** Always branch off `main` using descriptive names:
   - `feat/biomechanics-engine`
   - `feat/session-setup-ui`
   - `feat/pose-tracker-camera`
   - `feat/clip-capture-report`
   - `feat/voice-and-ai-coach`
3. **Commit & push per feature:** Verify (`typecheck`, `lint`, `test`, `build`) on the feature branch, push the branch to `origin`, merge cleanly into `main`, and push `main`.
4. **Never commit secrets:** Keep `.env.local` ignored; document optional env vars in `.env.example`.

## 3. Folder Architecture (`nextjs-react-architect`)
Follow strict **feature-first** layout under `src/`:
- `src/app/` — Next.js App Router pages, layouts, globals, and thin API route handlers (`src/app/api/**`). Keep `page.tsx` thin; delegate UI to feature components.
- `src/features/<feature>/` — Domain-owned modules (`components/`, `hooks/`, `lib/`, `api/`, `types.ts`, `index.ts`).
  - **Encapsulation rule:** Never import internal files of another feature; import only through `src/features/<name>/index.ts` or move shared primitives to `src/components/ui/` or `src/lib/`.
- `src/components/ui/` — Reusable, domain-agnostic UI primitives.
- `src/components/layout/` — Shared page shells and header.
- `src/hooks/` — Shared generic React hooks.
- `src/lib/` — Framework utilities, env validation (`src/lib/env.ts`), helpers.
- `src/types/` — Shared cross-cutting TypeScript types.

## 4. Coding & Quality Standards
- **Server-First:** Default to Server Components in `src/app/`; place `"use client"` only at interactive/browser-API leaves (camera, canvas, Web Speech, MediaPipe).
- **Strict TypeScript:** Zero `any`. Validate external/API payloads with `zod`.
- **Complete UI States:** Handle loading, camera permission denied/error (with retry + upload fallback), empty, and active recording states cleanly.
- **Verification Gate (`output-quality-gate`):** Before merging any feature branch, run and report:
  1. `npm run typecheck`
  2. `npm run lint`
  3. `npm test`
  4. `npm run build`
