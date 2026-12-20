import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin";
import { getRequestUser } from "@/lib/supabase/server";
import { adminReviewQueue, TalentIndexUnavailable } from "@/lib/talent-index/server";
import { buildScorecard } from "@/lib/talent-index/scorecard";
import { emptyStore } from "@/lib/talent-index/import-pipeline";

export const metadata = {
  title: "Music Talent Index Admin",
  robots: { index: false, follow: false },
};

export default async function TalentIndexAdminPage() {
  const user = await getRequestUser();
  if (!user?.email || !(await isAdmin())) redirect("/app");

  let queue = null;
  let unavailable: string | null = null;
  try {
    queue = await adminReviewQueue();
  } catch (error) {
    unavailable =
      error instanceof TalentIndexUnavailable
        ? error.message
        : "Admin review queue is temporarily unavailable.";
  }

  const store = emptyStore();
  if (queue) {
    store.entities = queue.publicEntities;
    store.identifiers = Array.from(new Set(queue.externalIdentifierEntityIds)).map(
      (entityId) => ({
        entityId,
        scheme: "aggregate",
        value: "",
        normalizedValue: "",
        url: null,
        confidence: 1,
        verifiedAt: null,
      }),
    );
  }
  const scorecard = buildScorecard(
    store,
    new Date(),
    queue
      ? {
          pendingReviewCandidates: queue.counts.pendingReviewCandidates,
          sourceRecords: queue.counts.sourceRecords,
          contactPointsStored: queue.counts.contactPoints,
        }
      : {},
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand">
        Admin
      </p>
      <h1 className="font-display text-4xl font-bold text-ink">Music Talent Index</h1>
      {unavailable ? (
        <section className="mt-8 rounded-ap border border-line bg-parchment p-6">
          <h2 className="font-display text-2xl font-bold text-ink">Not connected yet</h2>
          <p className="mt-2 text-ink-soft">{unavailable}</p>
        </section>
      ) : (
        <>
          <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Canonical entities", scorecard.canonicalEntities],
              ["Pending match reviews", scorecard.pendingReviewCandidates],
              ["With role", `${scorecard.entitiesWithRolePct}%`],
              ["With contact route", `${scorecard.entitiesWithLawfulContactRoutePct}%`],
              ["Claimed or verified", `${scorecard.entitiesClaimedOrVerifiedPct}%`],
              ["With location", `${scorecard.entitiesWithLocationPct}%`],
              ["Claim requests", queue?.counts.pendingClaimRequests ?? 0],
              ["Correction requests", queue?.counts.pendingCorrectionRequests ?? 0],
              ["Source records", scorecard.sourceRecords],
              ["Contact points stored", scorecard.contactPointsStored],
              ["With external ID", `${scorecard.entitiesWithExternalIdPct}%`],
              ["Queued contact requests", queue?.counts.queuedContactRequests ?? 0],
            ].map(([label, value]) => (
              <div key={label} className="rounded-ap border border-line bg-elevated p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">{label}</p>
                <p className="mt-2 font-display text-3xl font-bold text-ink">{value}</p>
              </div>
            ))}
          </section>
          <section className="mt-8 rounded-ap border border-line bg-elevated p-6">
            <h2 className="font-display text-2xl font-bold text-ink">Review queues</h2>
            <p className="mt-2 text-ink-soft">
              Match candidates, claim requests, and queued contact requests are
              decided through the admin API. Contact requests stay queued and
              unsent until a reviewed delivery path is approved.
            </p>
            <ul className="mt-4 space-y-2 text-ink">
              <li>Pending match candidates: {queue?.counts.pendingReviewCandidates ?? 0}</li>
              <li>Pending claim requests: {queue?.counts.pendingClaimRequests ?? 0}</li>
              <li>Pending correction requests: {queue?.counts.pendingCorrectionRequests ?? 0}</li>
              <li>Queued contact requests: {queue?.counts.queuedContactRequests ?? 0}</li>
            </ul>
          </section>
        </>
      )}
    </main>
  );
}
