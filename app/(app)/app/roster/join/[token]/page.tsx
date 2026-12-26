import type { Metadata } from "next";
import { EmptyState, PageHeader, Panel } from "@/components/console/kit";
import { AcceptInvite } from "@/components/roster/ArtistConsent";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { rosterEnabled } from "@/lib/roster/flags";
import { viewInvite, type InviteView } from "@/lib/roster/server";
import { createServerAuthClient, createServiceClient } from "@/lib/supabase/server";

// The link is private to one artist: keep it out of search and out of referrers.
export const metadata: Metadata = { title: "Roster invite", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function JoinRosterPage({ params }: { params: { token: string } }) {
  const { data: { user } } = await createServerAuthClient().auth.getUser();
  let invite: InviteView = { state: "gone" };
  if (rosterEnabled() && user) {
    try {
      invite = await viewInvite(createServiceClient(), params.token, { id: user.id, email: user.email ?? undefined });
    } catch {
      invite = { state: "unavailable" };
    }
  }
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      {invite.state === "ready" ? (
        <>
          <PageHeader eyebrow="Roster invite" title={`Join ${invite.roster}?`} subtitle={`${invite.inviter} wants to see some of your records so they can help you keep them in order. Only accept if you know them.`} />
          <Panel className="mt-6"><AcceptInvite token={params.token} roster={invite.roster} /></Panel>
        </>
      ) : invite.state === "wrong_email" ? (
        <>
          <PageHeader eyebrow="Roster invite" title="This invite is for a different email" subtitle={`You're signed in as ${user?.email ?? "another account"}. Sign out, then open the link again and sign in with the email it was sent to.`} />
          <div className="mt-6"><SignOutButton email={user?.email ?? undefined} /></div>
        </>
      ) : invite.state === "unavailable" ? (
        <EmptyState title="This invite couldn't be opened" body="Nothing was changed. Please open the link again in a minute." />
      ) : (
        <EmptyState title="This invite is no longer valid" body="It may have expired, been cancelled or already been used. Ask the person who sent it for a new link." href="/app/home" cta="Go to Home" />
      )}
    </div>
  );
}
