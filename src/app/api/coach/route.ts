import { NextResponse, type NextRequest } from "next/server";
import { deepCoachRequestSchema } from "@/lib/coach-schema";
import { getServerEnv } from "@/lib/env";

const GEMINI_MODEL = "gemini-2.0-flash";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const parsed = deepCoachRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          configured: false,
          feedback: null,
          message: "Invalid coaching request payload.",
        },
        { status: 400 },
      );
    }

    const env = getServerEnv();
    const headerKey = request.headers.get("x-gemini-api-key")?.trim();
    const apiKey = headerKey || env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        configured: false,
        feedback: null,
        message:
          "No Gemini API key configured. Your local MediaPipe Biomechanics Coach is running at 100% — add GEMINI_API_KEY in .env.local or Optional Settings to enable Vision commentary.",
      });
    }

    const { imageDataUrl, shot, handedness, score, metrics } = parsed.data;
    const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
      return NextResponse.json(
        {
          configured: true,
          feedback: null,
          message: "Could not decode image data URL.",
        },
        { status: 400 },
      );
    }

    const [, mimeType, base64Data] = match;
    const metricLines = metrics
      .map(
        (m) =>
          `- ${m.label}: ${m.unit === "deg" ? `${Math.round(m.value)}°` : `${m.value.toFixed(2)}x`} (target ${m.targetLabel}, status: ${m.status})`,
      )
      .join("\n");

    const prompt = [
      `You are an elite cricket batting coach reviewing a ${handedness}-handed batsman playing a ${shot.replace("_", " ")}.`,
      `Pose biomechanics score: ${score}/100.`,
      `Measured metrics:\n${metricLines}`,
      "Give 3 concise, practical bullet points (max 90 words total) covering: (1) what looks good, (2) the single biggest posture/bat-alignment fix visible in the frame, and (3) one simple drill to practice next.",
    ].join("\n\n");

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64Data,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 220,
          },
        }),
      },
    );

    if (!geminiRes.ok) {
      return NextResponse.json(
        {
          configured: true,
          feedback: null,
          message: `Gemini API returned HTTP ${geminiRes.status}. Verify your API key and quota.`,
        },
        { status: 502 },
      );
    }

    const geminiJson = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const feedbackText =
      geminiJson.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("")
        .trim() || null;

    return NextResponse.json({
      configured: true,
      feedback:
        feedbackText ??
        "Gemini could not generate feedback for this frame. Try a clearer shot image.",
    });
  } catch {
    return NextResponse.json(
      {
        configured: false,
        feedback: null,
        message: "Unexpected error while calling Deep AI Coach.",
      },
      { status: 500 },
    );
  }
}
