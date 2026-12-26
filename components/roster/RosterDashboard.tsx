import { Panel, ProgressBar, StatTile } from "@/components/console/kit";
import { buttonStyles } from "@/components/ui/button";
import { SCOPE_COPY, type RosterAction, type RosterArtist, type RosterSnapshot } from "@/lib/roster/model";
import { CONTACT_EMAIL } from "@/lib/contact";
import { CopyButton } from "./CopyButton";
import { BuySeats, EndButton, InviteForm, NameRosterForm } from "./RosterForms";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function ActionRow({ action }: { action: RosterAction }) {
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-brand">{action.artist}</p>
        <p className="font-semibold text-ink">{action.title}</p>
        <p className="mt-0.5 break-words text-sm text-ink-soft">{action.detail}</p>
        {action.deadline && (
          <p className={`mt-1 text-sm font-semibold ${action.kind === "deadline_passed" ? "text-danger" : "text-ink"}`}>
            {action.kind === "deadline_passed" ? "Deadline passed" : "Due"} {day(action.deadline)}
          </p>
        )}
      </div>
      <CopyButton text={action.message} label="Copy message" />
    </li>
  );
}

function ArtistCard({ artist }: { artist: RosterArtist }) {
  const { songs } = artist;
  return (
    <Panel title={artist.name}>
      {artist.email && <p className="-mt-2 truncate text-sm text-ink-soft">{artist.email}</p>}
      {artist.paused ? (
        <p className="mt-3 text-sm text-ink">Paused: you have more artists than seats. Remove an artist to bring this one back.</p>
      ) : (
        <>
          {songs && songs.total > 0 && (
            <div className="mt-4">
              <p className="mb-1.5 text-sm text-ink">{songs.complete} of {songs.total} {songs.total === 1 ? "song has" : "songs have"} complete paperwork</p>
              <ProgressBar value={(songs.complete / songs.total) * 100} label={`${artist.name}: songs with complete paperwork`} />
            </div>
          )}
          {songs?.total === 0 && <p className="mt-4 text-sm text-ink-soft">No songs saved yet.</p>}
          <p className="mt-3 text-sm text-ink-soft">{artist.actionCount === 0 ? "Nothing to fix in what they share." : `${artist.actionCount} ${artist.actionCount === 1 ? "thing" : "things"} to fix`}</p>
          {artist.unavailable.length > 0 && (
            <p role="alert" className="mt-2 text-sm font-medium text-danger">
              Couldn&apos;t load {artist.unavailable.map((s) => SCOPE_COPY[s].label.toLowerCase()).join(" or ")} right now, so this may be incomplete.
            </p>
          )}
        </>
      )}
      <p className="mt-3 text-xs text-ink-faint">Shares: {artist.scopes.map((s) => SCOPE_COPY[s].label.toLowerCase()).join(", ")}</p>
      <div className="mt-3 border-t border-line pt-3">
        <EndButton path={`/api/roster/members/${artist.memberId}`} label="Remove from roster" confirm="Yes, remove" done="Removed" />
      </div>
    </Panel>
  );
}

export function RosterDashboard({ roster, seatPrice, canBuy }: { roster: RosterSnapshot; seatPrice: number | null; canBuy: boolean }) {
  const { artists, actions, invites, seats } = roster;
  const withSongs = artists.filter((a) => a.songs !== null);
  const total = withSongs.reduce((n, a) => n + a.songs!.total, 0);
  const complete = withSongs.reduce((n, a) => n + a.songs!.complete, 0);
  const partial = artists.some((a) => a.unavailable.length > 0 || a.paused);
  return (
    <div className="mt-8 space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile value={`${seats.used} of ${seats.limit}`} label="Seats used, including open invites" />
        <StatTile value={actions.length} label="Things to fix" />
        <StatTile value={total > 0 ? `${complete} of ${total}` : "None yet"} label="Songs with complete paperwork" />
      </div>

      {artists.length > 0 && (
        <Panel
          title="What to fix first"
          action={actions.length > 0 ? <a href="/api/roster/export" download className={buttonStyles("secondary", "sm")}>Download list</a> : undefined}
        >
          {actions.length === 0 ? (
            <p className="text-sm text-ink-soft">{partial ? "Nothing found in the records that could be loaded." : "Nothing to fix in the records your artists share."}</p>
          ) : (
            <>
              <p className="text-sm text-ink-soft">Most urgent first. Only the artist can make the change, so copy the message and send it to them.</p>
              <ol className="mt-2 divide-y divide-line">
                {actions.map((a, i) => <ActionRow key={`${a.artistId}-${a.kind}-${i}`} action={a} />)}
              </ol>
            </>
          )}
        </Panel>
      )}

      <Panel title={artists.length === 0 && invites.length === 0 ? "Invite your first artist" : "Invite an artist"}>
        <p className="mb-4 text-sm text-ink-soft">They need their own Artispreneur account. They choose what you can see, and they see your roster name and your email.</p>
        <InviteForm seatsLeft={seats.limit - seats.used} />
        {invites.length > 0 && (
          <div className="mt-6 border-t border-line pt-4">
            <h3 className="text-sm font-semibold text-ink">Waiting for an answer</h3>
            <ul className="mt-2 divide-y divide-line">
              {invites.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="min-w-0 break-words"><span className="font-semibold text-ink">{i.name}</span> <span className="text-ink-soft">{i.email}, until {day(i.expiresAt)}</span></span>
                  <EndButton path={`/api/roster/invites/${i.id}`} label="Cancel invite" confirm="Yes, cancel" done="Cancelled" />
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-ink-soft">Lost a link? Invite the same email again. The old link stops working.</p>
          </div>
        )}
      </Panel>

      {artists.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-bold text-ink">Artists</h2>
          <div className="grid gap-4 md:grid-cols-2">{artists.map((a) => <ArtistCard key={a.memberId} artist={a} />)}</div>
        </section>
      )}

      {seatPrice !== null && (
        <Panel title="Need more seats?">
          <p className="mb-4 text-sm text-ink-soft">The Label plan is ${seatPrice} per artist seat per month, from 5 seats. Cancel any time.</p>
          {canBuy ? <BuySeats pricePerSeat={seatPrice} /> : (
            <p className="text-sm text-ink">You already have a paid plan, so <a className="font-semibold text-brand underline" href={`mailto:${CONTACT_EMAIL}?subject=Move%20to%20Label`}>email us</a> and we&apos;ll move you across without charging you twice.</p>
          )}
        </Panel>
      )}

      <details className="rounded-ap border border-line bg-card p-5 shadow-ap">
        <summary className="cursor-pointer text-sm font-semibold text-ink">Rename this roster</summary>
        <div className="mt-4"><NameRosterForm current={roster.workspace.name} /></div>
      </details>
    </div>
  );
}
