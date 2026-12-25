import { z } from "zod";

export const coachLanguageSchema = z.enum(["en", "hinglish"]);
export type CoachLanguage = z.infer<typeof coachLanguageSchema>;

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
  shot: z.enum(["stance", "cover_drive", "pull_shot", "badminton_smash"]),
  handedness: z.enum(["right", "left"]),
  score: z.number().min(0).max(100),
  language: coachLanguageSchema.default("en"),
  metrics: z.array(deepCoachMetricSchema).max(8),
});

export type DeepCoachRequest = z.infer<typeof deepCoachRequestSchema>;

export const deepCoachSectionsSchema = z.object({
  strength: z.string().min(1),
  priorityFix: z.string().min(1),
  batAndHead: z.string().min(1),
  drill: z.string().min(1),
});

export type DeepCoachSections = z.infer<typeof deepCoachSectionsSchema>;

export const deepCoachResponseSchema = z.object({
  configured: z.boolean(),
  feedback: z.string().nullable(),
  sections: deepCoachSectionsSchema.nullable().optional(),
  modelUsed: z.string().optional(),
  message: z.string().optional(),
});

export type DeepCoachResponse = z.infer<typeof deepCoachResponseSchema>;
