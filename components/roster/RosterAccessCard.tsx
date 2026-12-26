import { createServiceClient } from "@/lib/supabase/server";
import { rosterEnabled } from "@/lib/roster/flags";
import { listAccess, type RosterAccess } from "@/lib/roster/server";
import { AccessRow } from "./ArtistConsent";

/** Settings: every manager or label that can see this artist's records. */
export async function RosterAccessCard({ userId }: { userId: string }) {
  if (!rosterEnabled()) return null;
  let access: RosterAccess[] | null = null;
  try {
    access = await listAccess(createServiceClient(), userId);
  } catch {
    access = null;
  }
  return (
    <section id="roster" className="scroll-mt-24 rounded-ap border border-line bg-elevated p-5 shadow-ap">
      <h2 className="font-display text-lg">Who can see my records</h2>
      {access === null ? (
        <p className="mt-2 text-sm text-ink-soft">This couldn&apos;t be loaded right now. Refresh the page to try again.</p>
      ) : access.length === 0 ? (
        <p className="mt-2 text-sm text-ink-soft">No manager or label can see your records. If you accept a roster invite, it appears here.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {access.map((a) => <AccessRow key={a.memberId} memberId={a.memberId} roster={a.roster} manager={a.manager} scopes={a.scopes} />)}
        </ul>
      )}
    </section>
  );
}
