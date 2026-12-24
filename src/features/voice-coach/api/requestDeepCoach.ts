import {
  deepCoachResponseSchema,
  type DeepCoachRequest,
  type DeepCoachResponse,
} from "../types";

export async function requestDeepCoach(
  payload: DeepCoachRequest,
  optionalApiKey?: string,
): Promise<DeepCoachResponse> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (optionalApiKey && optionalApiKey.trim().length > 0) {
    headers["x-gemini-api-key"] = optionalApiKey.trim();
  }

  const res = await fetch("/api/coach", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  const data: unknown = await res.json();
  if (!res.ok) {
    const errMsg =
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof (data as { message?: unknown }).message === "string"
        ? (data as { message: string }).message
        : "Deep AI Coach request failed.";
    throw new Error(errMsg);
  }

  return deepCoachResponseSchema.parse(data);
}
