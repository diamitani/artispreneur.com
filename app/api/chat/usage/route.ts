import { restrictedGemini } from "@/lib/ai/byok-consent";
import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { getUserKey } from "@/lib/ai/user-key";
import { creditsEnabled } from "@/lib/credits/server";
import { getChatUsage } from "@/lib/agent/usage-server";
import { getPreferredByokKey } from "@/lib/byok";
import { freePoolConfigured } from "@/lib/ai/free-pool";

export const dynamic = "force-dynamic";

/**
 * GET — today's Ask Artie message allowance for the composer
 * ("16 of 20 messages left today"). { limited: false } when the plan has no
 * message count (paid plans, own AI key, credits).
 */
export async function GET(req: Request) {
  const user = await getRequestUser();
  if (!user) {
    // ?probe=1: the site-wide nudge layer only asks "signed in?". Answer
    // plainly so every signed-out page view doesn't log a 401 in the console.
    if (new URL(req.url).searchParams.get("probe") === "1") {
      return NextResponse.json({ signedIn: false }, { headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({ error: "Sign in to see your allowance." }, { status: 401 });
  }
  const unlimited = { limited: false, byokUrl: "/app/settings/keys", guideUrl: "/free-ai-key" };
  if (!isSupabaseConfigured()) return NextResponse.json(unlimited);
  try {
    const [key, multi] = await Promise.all([getUserKey(user.id), getPreferredByokKey(user.id)]);
    if (multi || key) return NextResponse.json({ ...unlimited, byok: true, restrictedGemini: restrictedGemini(multi ?? key) });
  } catch { return NextResponse.json({ error: "Key settings unavailable. Chat is paused rather than switching providers." }, { status: 503 }); }
  if (creditsEnabled()) return NextResponse.json(unlimited);
  const usage = await getChatUsage(createServiceClient(), user.id).catch(() => null);
  if (!usage) return NextResponse.json({ error: "Your allowance couldn't be loaded." }, { status: 503 });
  return NextResponse.json(
    { ...usage, freePool: freePoolConfigured(), byokUrl: "/app/settings/keys", guideUrl: "/free-ai-key" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
