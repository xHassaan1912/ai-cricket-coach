import { describe, expect, it } from "vitest";
import { deepCoachRequestSchema, deepCoachResponseSchema } from "./types";

describe("deepCoachRequestSchema", () => {
  it("accepts a valid deep coach payload and defaults language to en", () => {
    const parsed = deepCoachRequestSchema.safeParse({
      imageDataUrl: "data:image/jpeg;base64,/9j/4AAQ",
      shot: "cover_drive",
      handedness: "right",
      score: 84,
      metrics: [
        {
          label: "Front Knee Bend",
          value: 142,
          unit: "deg",
          targetLabel: "125°–152°",
          status: "good",
        },
      ],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.language).toBe("en");
    }
  });

  it("accepts hinglish coaching language and structured responses", () => {
    const req = deepCoachRequestSchema.safeParse({
      imageDataUrl: "data:image/png;base64,iVBORw0KGgo=",
      shot: "pull_shot",
      handedness: "left",
      score: 76,
      language: "hinglish",
      metrics: [],
    });
    expect(req.success).toBe(true);

    const res = deepCoachResponseSchema.safeParse({
      configured: true,
      feedback: "Great balance.",
      sections: {
        strength: "Head is still.",
        priorityFix: "Bend front knee slightly more.",
        batAndHead: "Bat path looks clean.",
        drill: "Do 10 shadow cover drives focusing on knee flex.",
      },
      modelUsed: "gemini-2.5-flash",
    });
    expect(res.success).toBe(true);
  });

  it("rejects non-image data URLs", () => {
    const parsed = deepCoachRequestSchema.safeParse({
      imageDataUrl: "https://example.com/photo.jpg",
      shot: "pull_shot",
      handedness: "left",
      score: 70,
      metrics: [],
    });
    expect(parsed.success).toBe(false);
  });
});
