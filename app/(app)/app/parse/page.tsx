import type { Metadata } from "next";
import { FileMagnifyingGlass } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Parse Sandbox",
  description: "Turn royalty statements, split sheets and contracts into structured data. Coming soon.",
};

/**
 * Parse Sandbox (IA v4). Placeholder until the parser ships: no uploads are
 * accepted here and nothing is parsed, so the page says so plainly and points
 * to the catalog upload that works today.
 */
export default function ParseSandboxPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="Parse Sandbox"
        title="Turn files into data"
        description="Upload a royalty statement, split sheet or contract and get clean, structured data you can review before it goes into your Database."
      />
      <EmptyState
        icon={<FileMagnifyingGlass className="h-6 w-6" />}
        title="Coming soon"
        description="The Parse Sandbox isn't available yet, so nothing can be uploaded here. To add songs today, use the catalog upload."
        action={
          <ButtonLink href="/app/catalog/upload" variant="secondary">
            Upload to your catalog
          </ButtonLink>
        }
      />
    </div>
  );
}
