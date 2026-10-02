import type { Product } from "@/lib/products";

export type SkillAccess = "subscription" | "owned" | "preview" | "locked";

/**
 * One skill's access for one user. Pure (no I/O) so the rule is testable and
 * matches authorizeServiceRun in lib/entitlements.ts exactly:
 *   free marketplace skill → always usable by a signed-in member
 *   subscription → every skill · purchase → that skill · preview left → preview
 */
export function skillAccessFor(input: {
  product: Product | undefined;
  isFree: (p: Product) => boolean;
  subscribed: boolean;
  owned: boolean;
  previewsLeft: number;
  previewsKnown: boolean;
}): SkillAccess {
  if (input.subscribed) return "subscription";
  // Free skills never run out: report them like an owned skill so the agent
  // loads the playbook every time instead of showing a lock after one use.
  if (input.owned || (input.product && input.isFree(input.product))) return "owned";
  if (input.previewsKnown && input.previewsLeft > 0) return "preview";
  return "locked";
}
