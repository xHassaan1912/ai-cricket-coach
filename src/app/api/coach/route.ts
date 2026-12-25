import { NextResponse, type NextRequest } from "next/server";
import {
  deepCoachRequestSchema,
  deepCoachSectionsSchema,
  type DeepCoachSections,
} from "@/lib/coach-schema";
import { getServerEnv } from "@/lib/env";

const GEMINI_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
] as const;

async function callGeminiModel(
  model: string,
  apiKey: string,
  prompt: string,
  mimeType: string,
  base64Data: string,
) {
  return fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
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
          temperature: 0.35,
          maxOutputTokens: 700,
          responseMimeType: "application/json",
        },
      }),
    },
  );
}

function tryParseSections(rawText: string): DeepCoachSections | null {
  try {
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const json: unknown = JSON.parse(cleaned);
    const parsed = deepCoachSectionsSchema.safeParse(json);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const parsed = deepCoachRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          configured: false,
          feedback: null,
          sections: null,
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
        sections: null,
        message:
          "No Gemini API key configured yet. Your local MediaPipe Biomechanics Coach works 100% offline — tap 'AI Key' in the header (free key from aistudio.google.com) or set GEMINI_API_KEY in Vercel to unlock Vision commentary.",
      });
    }

    const { imageDataUrl, shot, handedness, score, language, metrics } =
      parsed.data;
    const match = imageDataUrl.match(
      /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/,
    );
    if (!match) {
      return NextResponse.json(
        {
          configured: true,
          feedback: null,
          sections: null,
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

    const languageInstruction =
      language === "hinglish"
        ? "Write every value in natural, clear Roman Urdu / Hinglish cricket coaching style (e.g. 'Front knee thoda aur bend karein aur lead elbow upar rakhein')."
        : "Write every value in crisp, direct, motivating English cricket coaching style.";

    const isBadminton = shot === "badminton_smash";
    const coachRolePrompt = isBadminton
      ? `You are an elite international badminton coach reviewing a ${handedness}-handed player in an overhead smash ready position.`
      : `You are an elite international cricket batting coach reviewing a ${handedness}-handed batsman playing a ${shot.replace("_", " ")}.`;

    const equipmentHint = isBadminton
      ? 'Return ONLY valid JSON with exact keys: {"strength": "...", "priorityFix": "...", "batAndHead": "...", "drill": "..."}. Keep each field to 1 short, specific sentence (under 24 words). In batAndHead, comment on racket-arm trophy load and head tracking (or hand path if shadow practice).'
      : 'Return ONLY valid JSON with exact keys: {"strength": "...", "priorityFix": "...", "batAndHead": "...", "drill": "..."}. Keep each field to 1 short, specific sentence (under 24 words). If no bat is visible (shadow practice), comment on hand/wrist path and head position.';

    const prompt = [
      coachRolePrompt,
      `Pose biomechanics score: ${score}/100.`,
      `Measured joint metrics:\n${metricLines}`,
      languageInstruction,
      equipmentHint,
    ].join("\n\n");

    let lastStatus = 502;
    for (const model of GEMINI_MODELS) {
      const geminiRes = await callGeminiModel(
        model,
        apiKey,
        prompt,
        mimeType,
        base64Data,
      );

      if (!geminiRes.ok) {
        lastStatus = geminiRes.status;
        if (
          geminiRes.status === 404 ||
          geminiRes.status === 400 ||
          geminiRes.status === 503
        ) {
          continue;
        }
        return NextResponse.json(
          {
            configured: true,
            feedback: null,
            sections: null,
            message:
              geminiRes.status === 401 || geminiRes.status === 403
                ? "Invalid Gemini API key. Check your key in Google AI Studio and try again."
                : geminiRes.status === 429
                  ? "Gemini free-tier rate limit hit. Wait a few seconds and retry."
                  : `Gemini API returned HTTP ${geminiRes.status}.`,
          },
          { status: 502 },
        );
      }

      const geminiJson = (await geminiRes.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const rawText =
        geminiJson.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? "")
          .join("")
          .trim() || "";

      const sections = tryParseSections(rawText);
      const feedbackText = sections
        ? `${sections.strength} ${sections.priorityFix} ${sections.batAndHead} Drill: ${sections.drill}`
        : rawText || null;

      return NextResponse.json({
        configured: true,
        feedback:
          feedbackText ??
          "Gemini could not generate feedback for this frame. Try a clearer shot image.",
        sections,
        modelUsed: model,
      });
    }

    return NextResponse.json(
      {
        configured: true,
        feedback: null,
        sections: null,
        message: `Gemini API returned HTTP ${lastStatus}. Verify your API key and quota.`,
      },
      { status: 502 },
    );
  } catch {
    return NextResponse.json(
      {
        configured: false,
        feedback: null,
        sections: null,
        message: "Unexpected error while calling Deep AI Coach.",
      },
      { status: 500 },
    );
  }
}
