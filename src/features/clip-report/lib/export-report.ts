import {
  SHOT_DEFINITIONS,
  type CapturedFrame,
} from "@/features/biomechanics";
import { drawAnnotatedPose } from "@/features/pose-tracker";

export interface RenderReportOptions {
  showTargetGuide: boolean;
  showAngles: boolean;
}

export function renderAnnotatedReportCanvas(
  canvas: HTMLCanvasElement,
  frame: CapturedFrame,
  options: RenderReportOptions,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve();
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Draw skeleton, angles, dashed cyan target guide, and correction arrows
      drawAnnotatedPose(ctx, frame.landmarks, frame.analysis, {
        width: canvas.width,
        height: canvas.height,
        mirrored: false,
        showTargetGuide: options.showTargetGuide,
        showAngles: options.showAngles,
        showCorrectionArrows: options.showTargetGuide,
      });

      // Top-left watermark / summary stamp for downloadable correction image
      const shotTitle = SHOT_DEFINITIONS[frame.analysis.shot].title;
      const handedLabel =
        frame.analysis.handedness === "right" ? "RH" : "LH";
      const brandLabel =
        frame.analysis.shot === "badminton_smash"
          ? "AI SPORTS COACH"
          : "AI CRICKET COACH";
      const headerText = `${brandLabel} • ${shotTitle} (${handedLabel}) • Score ${frame.analysis.bodyVisible ? frame.analysis.score : "--"}/100`;

      ctx.save();
      ctx.font = "700 13px system-ui, -apple-system, sans-serif";
      const padX = 12;
      const textW = ctx.measureText(headerText).width;
      const boxW = Math.min(canvas.width - 24, textW + padX * 2);
      const boxH = 30;

      ctx.fillStyle = "rgba(2, 6, 23, 0.85)";
      ctx.beginPath();
      ctx.roundRect(12, 12, boxW, boxH, 9);
      ctx.fill();

      ctx.strokeStyle = "rgba(16, 185, 129, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.textBaseline = "middle";
      ctx.fillText(headerText, 12 + padX, 12 + boxH / 2);

      // Bottom primary coaching instruction banner baked into exported PNG
      const tipText = frame.analysis.primaryTip;
      ctx.font = "600 13px system-ui, -apple-system, sans-serif";
      const footerH = 38;
      ctx.fillStyle = "rgba(2, 6, 23, 0.86)";
      ctx.beginPath();
      ctx.roundRect(12, canvas.height - footerH - 12, canvas.width - 24, footerH, 10);
      ctx.fill();

      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(tipText, 24, canvas.height - footerH / 2 - 12, canvas.width - 48);
      ctx.restore();

      resolve();
    };
    img.onerror = () => reject(new Error("Could not render report image."));
    img.src = frame.dataUrl;
  });
}

export function downloadCanvasAsPng(
  canvas: HTMLCanvasElement,
  filename: string,
) {
  const url = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
}
