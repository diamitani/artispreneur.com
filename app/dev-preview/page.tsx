"use client";
/**
 * DEV-ONLY visual preview for the free-chat/BYOK work. Renders the new
 * ByokCard (enabled + deployment-off states) and ArtieNudges states without
 * auth or a backend. Production builds return 404 via the guard in the
 * default export. Never linked from product pages.
 *
 * Views: /dev-preview?view=byok-on | byok-off | nudge-lost | nudge-dwell
 */
import { notFound, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ByokCard } from "@/components/settings/ByokCard";
import { ArtieNudges } from "@/components/nudges/ArtieNudges";

// Patch fetch BEFORE ByokCard mounts (module scope) so its initial
// /api/settings/ai-key read returns a signed-in, enabled, no-key response.
if (typeof window !== "undefined") {
  const orig = window.fetch.bind(window);
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).includes("/api/settings/ai-key") && sessionStorage.getItem("dev_preview_byok") === "on") {
      return Promise.resolve(new Response(JSON.stringify({ configured: false, provider: null }), { status: 200, headers: { "content-type": "application/json" } }));
    }
    return orig(input, init);
  }) as typeof fetch;
}

function Preview({ view }: { view: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (view === "byok-on") sessionStorage.setItem("dev_preview_byok", "on");
    // Seed session state BEFORE ArtieNudges mounts (strict mode is disabled
    // on the dev server running this preview via DEV_PREVIEW_NOSTRICT=1).
    if (view === "nudge-lost") sessionStorage.setItem("artie_tips_v1", JSON.stringify({ pageViews: 3, shown: [], dismissed: [] }));
    if (view === "nudge-dwell") sessionStorage.setItem("artie_tips_v1", JSON.stringify({ pageViews: 0, shown: [], dismissed: [] }));
    setReady(true);
  }, [view]);
  if (!ready) return null;
  if (view === "byok-on" || view === "byok-off") {
    return <main className="mx-auto max-w-2xl p-6"><ByokCard /></main>;
  }
  return (
    <main className="p-6">
      <h1 className="font-display text-2xl">Preview canvas (nudge target page)</h1>
      <p className="mt-2 text-sm">The Artie tip card appears bottom-right {view === "nudge-dwell" ? "after the dwell timer" : "immediately (4th page view this session)"}.</p>
      <ArtieNudges />
    </main>
  );
}

export default function DevPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <SuspenseWrapper />
  );
}

import { Suspense } from "react";
function SuspenseWrapper() {
  return <Suspense fallback={null}><Inner /></Suspense>;
}
function Inner() {
  const params = useSearchParams();
  return <Preview view={params.get("view") ?? "byok-on"} />;
}
