import { sharedModelPrivacyHold } from "@/lib/ai/shared-model-hold";
import { requireVaultUser } from "@/lib/vault/api";

export const runtime = "nodejs";

export async function POST() {
  const auth = await requireVaultUser("vault-contracts-ai");
  if ("error" in auth) return auth.error;
  return sharedModelPrivacyHold("AI contract processing is paused to protect private agreements. Manual templates and instant checks remain available.");
}
