import { NextRequest, NextResponse } from "next/server";
import { generateText } from "ai";
import { getRequestUser } from "@/lib/supabase/server";
import { checkEndpointRateLimit } from "@/lib/rate-limit";
import { validProvider } from "@/lib/ai/user-key";
import { userModel, userModelId } from "@/lib/ai/provider";

export const dynamic = "force-dynamic";
export const maxDuration = 30;
const headers = { "Cache-Control": "no-store" };

/** POST /api/settings/ai-key/test — try a pasted key against its provider
 * with one tiny request, without saving it. Lets the Connect-your-AI screen
 * confirm a key works before the artist stores it. */
export async function POST(req: NextRequest) {
  if (process.env.ARTISPRENEUR_BYOK_ENABLED !== "true") {
    return NextResponse.json({ error: "Keys are not available." }, { status: 403, headers });
  }
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in from this site to test a key." }, { status: 401, headers });
  if (req.headers.get("origin") !== req.nextUrl.origin) {
    return NextResponse.json({ error: "Sign in from this site to test a key." }, { status: 401, headers });
  }
  const rate = await checkEndpointRateLimit(user.id, "chat");
  if (!rate.allowed) return NextResponse.json({ error: "Wait a moment, then test again." }, { status: 429, headers });
  try {
    const raw = await req.text();
    if (raw.length > 4096) return NextResponse.json({ error: "Request too large." }, { status: 413, headers });
    const body = JSON.parse(raw);
    if (!validProvider(body.provider) || typeof body.key !== "string" || body.key.trim().length < 20 || body.key.length > 512 || /\s/.test(body.key.trim())) {
      return NextResponse.json({ error: "That does not look like a key yet. Paste the whole key." }, { status: 422, headers });
    }
    const credential = { provider: body.provider, key: body.key.trim() };
    await generateText({ model: userModel(credential), prompt: "Reply with the word ok.", maxOutputTokens: 4, maxRetries: 0 });
    return NextResponse.json({ ok: true, provider: body.provider, model: userModelId(credential) }, { headers });
  } catch (err) {
    const msg = String(err).toLowerCase();
    const friendly = msg.includes("401") || msg.includes("403") || msg.includes("api key") || msg.includes("unauthorized")
      ? "The provider did not accept that key. Copy it again from your provider account and try once more."
      : "The test did not go through. Check the key and your connection, then try again.";
    return NextResponse.json({ ok: false, error: friendly }, { status: 200, headers });
  }
}
