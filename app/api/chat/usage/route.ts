import { NextResponse } from "next/server";
import { createServiceClient, getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { getUserKey } from "@/lib/ai/user-key";
import { creditsEnabled } from "@/lib/credits/server";
import { getChatUsage } from "@/lib/agent/usage-server";
import { listByokKeys } from "@/lib/byok";
import { freePoolConfigured } from "@/lib/ai/free-pool";

export const dynamic = "force-dynamic";

/**
 * GET — today's Ask Artie message allowance for the composer
 * ("16 of 20 messages left today"). { limited: false } when the plan has no
 * message count (paid plans, own AI key, credits).
 */
export async function GET() {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in to see your allowance." }, { status: 401 });
  const unlimited = { limited: false, byokUrl: "/app/settings/keys", guideUrl: "/free-ai-key" };
  if (!isSupabaseConfigured() || creditsEnabled()) return NextResponse.json(unlimited);
  const key = await getUserKey(user.id).catch(() => null);
  if (key) return NextResponse.json(unlimited);
  const multi = await listByokKeys(user.id).catch(() => []);
  if (multi.length > 0) return NextResponse.json({ ...unlimited, byok: true });
  const usage = await getChatUsage(createServiceClient(), user.id).catch(() => null);
  if (!usage) return NextResponse.json({ error: "Your allowance couldn't be loaded." }, { status: 503 });
  return NextResponse.json(
    { ...usage, freePool: freePoolConfigured(), byokUrl: "/app/settings/keys", guideUrl: "/free-ai-key" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
