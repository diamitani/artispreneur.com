import { NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { creditsEnabled } from "@/lib/credits/server";
import { CHAT_MODELS, configuredChatModels } from "@/lib/agent/model-selection";
import { getUserKey } from "@/lib/ai/user-key";
import { getPreferredByokKey } from "@/lib/byok";
import { compAccountFor } from "@/lib/comp";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const ownKey = Boolean((await getUserKey(user.id)) || (await getPreferredByokKey(user.id)));
    // Comped accounts get the picker even with credit chat off platform-wide:
    // their picks run on the paid gateway and settle against their grant.
    const comp = compAccountFor(user.email);
    const enabled = !ownKey && (creditsEnabled() || Boolean(comp)) && Boolean(process.env.AI_GATEWAY_API_KEY);
    const allowed = new Set(enabled ? configuredChatModels().map((m) => m.id) : []);
    return NextResponse.json({
      ownKey,
      note: ownKey ? "Auto uses your own AI key. Your provider's model settings apply." : "Auto picks the best available model for each message. Free and paid plans include daily messages; picking a specific paid model uses credits from your wallet (Settings > Credits).",
      models: [{ id: "auto", label: "Auto (recommended)", available: true }, ...CHAT_MODELS.map((model) => ({ ...model, available: allowed.has(model.id), reason: allowed.has(model.id) ? null : "Not enabled yet" }))],
    });
  } catch {
    return NextResponse.json({ error: "Model settings are unavailable. Keep Auto and retry later." }, { status: 503 });
  }
}
