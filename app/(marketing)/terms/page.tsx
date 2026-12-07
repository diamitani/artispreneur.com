import type { Metadata } from "next";
import LegalLayout from "../legal/layout";
import TermsPage from "../legal/terms/page";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Terms of Sale",
  description:
    "Artispreneur Terms of Sale from Diamitani Industries: plans and pricing (Free, All-Access $9.99/mo, Pro $200/mo, Label $25/seat/mo on waitlist), MCP and API key rules, acceptable use, and liability limits.",
  path: "/terms",
  canonicalPath: "/legal/terms",
});

/**
 * Root-level terms URL (artispreneur.com/terms). Renders the same canonical
 * document as /legal/terms so the two URLs never drift apart.
 */
export default function TermsRootPage() {
  return (
    <LegalLayout>
      <TermsPage />
    </LegalLayout>
  );
}
