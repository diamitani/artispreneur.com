import { sharedModelPrivacyHold } from "@/lib/ai/shared-model-hold";
export const dynamic = "force-dynamic";

// Existing jobs may be settled, but cannot read account context via this bridge.
export async function POST() {
  return sharedModelPrivacyHold("Background model tools are paused to protect artist data.", 423);
}
