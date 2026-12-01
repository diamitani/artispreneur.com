import type { Metadata } from "next";
import LegalLayout from "../legal/layout";
import PrivacyPage from "../legal/privacy/page";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description:
    "Artispreneur privacy policy from Diamitani Industries: what data we collect (account, usage, content, MCP and API keys), payments handled by Stripe, no sale of your data, and your rights.",
  path: "/privacy",
  canonicalPath: "/legal/privacy",
});

/**
 * Root-level privacy URL (artispreneur.com/privacy). Renders the same
 * canonical document as /legal/privacy so the two URLs never drift apart.
 */
export default function PrivacyRootPage() {
  return (
    <LegalLayout>
      <PrivacyPage />
    </LegalLayout>
  );
}
