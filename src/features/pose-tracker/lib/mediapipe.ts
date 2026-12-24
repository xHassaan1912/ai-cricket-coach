import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";
import type { LandmarkPoint } from "@/features/biomechanics";

const WASM_BASE_URL =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm";
const MODEL_ASSET_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

let videoLandmarkerPromise: Promise<PoseLandmarker> | null = null;
let imageLandmarkerPromise: Promise<PoseLandmarker> | null = null;

async function createLandmarker(
  runningMode: "VIDEO" | "IMAGE",
): Promise<PoseLandmarker> {
  const vision = await FilesetResolver.forVisionTasks(WASM_BASE_URL);

  try {
    return await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: MODEL_ASSET_URL,
        delegate: "GPU",
      },
      runningMode,
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  } catch {
    // Fallback cleanly to CPU delegate if WebGL/GPU initialization fails
    return await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: MODEL_ASSET_URL,
        delegate: "CPU",
      },
      runningMode,
      numPoses: 1,
      minPoseDetectionConfidence: 0.5,
      minPosePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
  }
}

export function getVideoPoseLandmarker(): Promise<PoseLandmarker> {
  if (!videoLandmarkerPromise) {
    videoLandmarkerPromise = createLandmarker("VIDEO").catch((err) => {
      videoLandmarkerPromise = null;
      throw err;
    });
  }
  return videoLandmarkerPromise;
}

export function getImagePoseLandmarker(): Promise<PoseLandmarker> {
  if (!imageLandmarkerPromise) {
    imageLandmarkerPromise = createLandmarker("IMAGE").catch((err) => {
      imageLandmarkerPromise = null;
      throw err;
    });
  }
  return imageLandmarkerPromise;
}

export function mapLandmarks(
  rawLandmarks: Array<{ x: number; y: number; z: number; visibility?: number }> | undefined,
): LandmarkPoint[] {
  if (!rawLandmarks || rawLandmarks.length === 0) {
    return [];
  }
  return rawLandmarks.map((pt) => ({
    x: pt.x,
    y: pt.y,
    z: pt.z,
    visibility: pt.visibility ?? 1,
  }));
}
