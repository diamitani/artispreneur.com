import type { Metadata } from "next";
import Link from "next/link";
import { createServerAuthClient, createServiceClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Catalog",
  description: "Your source of truth for tracks, ISRCs, splits, and release status.",
};

interface Track {
  id: string;
  title: string;
  isrc: string | null;
  status: "draft" | "unreleased" | "released";
  created_at: string;
}

const STATUS_STYLES: Record<Track["status"], string> = {
  draft: "bg-bg-muted text-ink-soft",
  unreleased: "bg-brand/10 text-brand",
  released: "bg-success/10 text-success",
};

export default async function CatalogPage() {
  let tracks: Track[] = [];
  let error: string | null = null;

  if (!isSupabaseConfigured()) {
    error = "Catalog is not configured yet. Supabase env vars are missing.";
  } else {
    try {
      const supabase = createServerAuthClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const sb = createServiceClient();
        const { data, error: qErr } = await sb
          .from("catalog_tracks")
          .select("id,title,isrc,status,created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });
        if (qErr) error = `Catalog read failed: ${qErr.message}`;
        else tracks = (data ?? []) as Track[];
      }
    } catch (err) {
      error = err instanceof Error ? err.message : "Catalog read failed";
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl">Catalog</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Your source of truth for tracks, ISRCs, splits, and release status. The agent reads this
            when it works for you.
          </p>
        </div>
        <Link
          href="/app?seed=Add%20a%20new%20track%20to%20my%20catalog.%20Ask%20me%20for%20the%20title%2C%20ISRC%20if%20I%20have%20one%2C%20and%20its%20release%20status."
          className="rounded-ap bg-brand px-4 py-2.5 text-sm font-semibold text-[#0a0a0a] transition hover:bg-brand-deep hover:text-white"
        >
          Add a track via agent
        </Link>
      </header>

      {error ? (
        <div className="rounded-ap border border-danger/40 bg-danger/10 p-5 text-sm text-ink">
          {error}
        </div>
      ) : tracks.length === 0 ? (
        <div className="rounded-ap border border-dashed border-line p-12 text-center">
          <p className="font-display text-xl">No tracks yet</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-ink-soft">
            Add your first track and the agent can pull it into bios, EPKs, release plans,
            and royalty walkthroughs automatically.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-ap border border-line bg-elevated shadow-ap">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wider text-ink-faint">
                <th className="px-5 py-3 font-semibold">Title</th>
                <th className="px-5 py-3 font-semibold">ISRC</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Added</th>
              </tr>
            </thead>
            <tbody>
              {tracks.map((t) => (
                <tr key={t.id} className="border-b border-line/60 transition last:border-0 hover:bg-bg-muted/50">
                  <td className="px-5 py-3.5 font-medium text-ink">{t.title}</td>
                  <td className="px-5 py-3.5 font-mono text-xs text-ink-soft">{t.isrc ?? "No ISRC"}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={cn(
                        "inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
                        STATUS_STYLES[t.status],
                      )}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-ink-soft">
                    {new Date(t.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
