import { z } from "zod";

export const deepCoachMetricSchema = z.object({
  label: z.string().min(1),
  value: z.number(),
  unit: z.enum(["deg", "ratio"]),
  targetLabel: z.string().min(1),
  status: z.enum(["good", "warning", "needs_fix"]),
});

export const deepCoachRequestSchema = z.object({
  imageDataUrl: z
    .string()
    .startsWith("data:image/", "Expected a valid image data URL"),
  shot: z.enum(["stance", "cover_drive", "pull_shot"]),
  handedness: z.enum(["right", "left"]),
  score: z.number().min(0).max(100),
  metrics: z.array(deepCoachMetricSchema).max(8),
});

export type DeepCoachRequest = z.infer<typeof deepCoachRequestSchema>;

export const deepCoachResponseSchema = z.object({
  configured: z.boolean(),
  feedback: z.string().nullable(),
  message: z.string().optional(),
});

export type DeepCoachResponse = z.infer<typeof deepCoachResponseSchema>;
