import type { Metadata } from "next";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { ITEM_TYPES } from "@/lib/desks/config";
import { getSection } from "@/lib/ia";
import { PageHeader, SubNav } from "@/components/ui/primitives";
import { ButtonLink } from "@/components/ui/button";
import LibraryClient, { type LibraryEntry } from "@/components/library/LibraryClient";

export const metadata: Metadata = {
  title: "Outputs · The Artist Vault",
  description: "Every deliverable you have saved in The Artist Vault: docs, bios, pitches, plans and EPKs.",
};

export const dynamic = "force-dynamic";

const MAX_ITEMS = 300;

async function loadLibrary(): Promise<{ entries: LibraryEntry[]; error: string | null }> {
  if (!isSupabaseConfigured()) return { entries: [], error: "Storage isn’t configured in this environment." };
  try {
    const {
      data: { user },
    } = await createServerAuthClient().auth.getUser();
    if (!user) return { entries: [], error: "Sign in to see your Vault." };
    const sb = createServiceClient();

    const [itemsRes, desksRes, epkRes] = await Promise.all([
      sb
        .from("desk_items")
        .select("id,desk_id,type,title,body,status,source,updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(MAX_ITEMS),
      sb.from("desks").select("id,name").eq("user_id", user.id),
      sb.from("epk_packages").select("id,package,updated_at").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(100),
    ]);

    const deskNames = new Map<string, string>((desksRes.data ?? []).map((d) => [d.id as string, d.name as string]));
    const entries: LibraryEntry[] = [];

    for (const row of itemsRes.data ?? []) {
      const type = row.type as string;
      entries.push({
        id: `item-${row.id as string}`,
        title: (row.title as string) || "Untitled",
        type,
        typeLabel: (ITEM_TYPES as Record<string, string>)[type] ?? "Doc",
        status: (row.status as "draft" | "review" | "final") ?? "draft",
        source: (row.source as string) ?? "manual",
        where: deskNames.get(row.desk_id as string) ?? "Team",
        excerpt: String(row.body ?? "").replace(/[#*_>`-]/g, "").replace(/\s+/g, " ").trim().slice(0, 180),
        updatedAt: row.updated_at as string,
        href: `/app/desks/${row.desk_id as string}?item=${encodeURIComponent(row.id as string)}`,
      });
    }

    for (const row of epkRes.data ?? []) {
      const pkg = (row.package ?? {}) as {
        inputs?: { artistName?: string };
        templateType?: string;
        bios?: { tagline?: string };
      };
      entries.push({
        id: `epk-${row.id as string}`,
        title: `${pkg.inputs?.artistName ?? "Artist"} EPK`,
        type: "epk",
        typeLabel: "EPK",
        // A generated package has no recorded human final-review decision.
        status: "draft",
        source: "agent",
        where: pkg.templateType === "kit" ? "Complete kit (4 views)" : `${pkg.templateType ?? "General"} template`,
        excerpt: pkg.bios?.tagline ?? "",
        updatedAt: row.updated_at as string,
        href: `/app/epk?epk=${encodeURIComponent(row.id as string)}`,
      });
    }

    entries.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
    const failed = itemsRes.error && epkRes.error;
    return { entries, error: failed ? "Your outputs couldn’t be loaded right now. Refresh in a minute." : null };
  } catch {
    return { entries: [], error: "Your outputs couldn’t be loaded right now. Refresh in a minute." };
  }
}

export default async function LibraryPage() {
  const { entries, error } = await loadLibrary();
  const section = getSection("vault");
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <PageHeader
        eyebrow="The Artist Vault · Outputs"
        title="Everything you’ve made"
        description="Saved outputs are listed by their latest update. Open one to review or export it. An update date is not version history or approval."
        actions={<ButtonLink href="/app/shop">Make something new</ButtonLink>}
      />

      <LibraryClient entries={entries} error={error} />
    </div>
  );
}
