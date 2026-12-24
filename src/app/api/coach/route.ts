import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      status: "unimplemented",
      message: "Deep AI Coach endpoint will be implemented on feat/voice-and-ai-coach.",
    },
    { status: 501 },
  );
}
