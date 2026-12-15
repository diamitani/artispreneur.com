import { NextResponse } from "next/server";

export function sharedModelPrivacyHold(message = "Shared AI is paused to protect artist data. Use your own AI key in Settings to continue.", status = 503) {
  return NextResponse.json({ error: message, code: "SHARED_MODEL_PRIVACY_HOLD" }, { status, headers: { "Cache-Control": "no-store" } });
}
