import { z } from "zod";

const serverEnvSchema = z.object({
  GEMINI_API_KEY: z.string().trim().optional(),
});

export function getServerEnv() {
  return serverEnvSchema.parse({
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  });
}
