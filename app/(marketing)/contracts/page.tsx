import { permanentRedirect } from "next/navigation";

/**
 * WS13 (C2): /contracts is now a permanent redirect to /split-sheets, per
 * CAMPAIGN-TEST-PACKAGE-2026-10-23.md Campaign 2 (short link /contracts
 * redirects to the split sheets landing). The same redirect is also declared
 * in next.config.mjs, the codebase redirect pattern, so it holds even if
 * this file is removed.
 *
 * What was here: the public contract template library page (template picker,
 * per-template index, FAQ, JSON-LD). The template library itself still lives
 * for signed-in members in the Vault contract sender (/app/vault/contracts),
 * which is where /split-sheets sends its primary CTA. See WS13 report for
 * the tension this creates for the public template index and inbound links.
 */
export default function ContractsRedirectPage() {
  permanentRedirect("/split-sheets");
}
