import { describe, expect, it } from "vitest";
import { deepCoachRequestSchema } from "./types";

describe("deepCoachRequestSchema", () => {
  it("accepts a valid deep coach payload", () => {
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
