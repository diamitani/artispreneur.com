import { NextResponse } from "next/server";
import { getRequestUser } from "@/lib/supabase/server";
import { creditsEnabled } from "@/lib/credits/server";
import { CHAT_MODELS, configuredChatModels } from "@/lib/agent/model-selection";
import { getUserKey } from "@/lib/ai/user-key";
import { getPreferredByokKey } from "@/lib/byok";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getRequestUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const ownKey = Boolean((await getUserKey(user.id)) || (await getPreferredByokKey(user.id)));
    const enabled = !ownKey && creditsEnabled() && Boolean(process.env.AI_GATEWAY_API_KEY);
    const allowed = new Set(enabled ? configuredChatModels().map((m) => m.id) : []);
    return NextResponse.json({
      ownKey,
      note: ownKey ? "Auto uses your own AI key. Your provider's model settings apply." : "Auto keeps your current free or plan route. Paid gateway default: Gemini 3.8 Flash (unless the operator set a model override). Credit models require an enabled credit wallet and sufficient balance. Charges use actual model cost / 0.70, rounded up to credits. No automatic paid fallback.",
      models: [{ id: "auto", label: "Auto (current route)", available: true }, ...CHAT_MODELS.map((model) => ({ ...model, available: allowed.has(model.id), reason: allowed.has(model.id) ? null : "Not enabled yet" }))],
    });
  } catch {
    return NextResponse.json({ error: "Model settings are unavailable. Keep Auto and retry later." }, { status: 503 });
  }
}
