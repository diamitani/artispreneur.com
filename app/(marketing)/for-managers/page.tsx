import type { Metadata } from "next";
import { SongCheck } from "@/components/roster/SongCheck";
import { ButtonLink, buttonStyles } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/primitives";
import { CONTACT_EMAIL } from "@/lib/contact";
import { LABEL_PRICE_CENTS } from "@/lib/products";
import { labelCheckoutEnabled, rosterEnabled } from "@/lib/roster/flags";
import { LABEL_MIN_SEATS, PILOT_SEATS, ROSTER_SCOPES, SCOPE_COPY } from "@/lib/roster/model";
import { pageMetadata } from "@/lib/seo/site";

/**
 * Managers and labels. The page follows the feature switches (lib/roster/flags),
 * so it never offers something that isn't live: with the roster off it says so
 * and takes interest by email; with it on, it opens the real workspace.
 */
export const metadata: Metadata = pageMetadata({
  title: "Roster workspace for music managers and labels",
  description: "See every artist you manage in one list: missing ISRC codes, splits that don't add up, unsigned contracts and royalty deadlines, most urgent first.",
  path: "/for-managers",
});

const CHECKS = [
  ["Royalty deadlines", "Anything a royalty check found with a date on it, passed dates first."],
  ["Splits that don't add up", "Songs where publishing or master shares don't total 100%."],
  ["Missing ISRC codes", "Released songs with no recording code saved."],
  ["Other royalty gaps", "Anything else a royalty check found, with its source."],
  ["Unsigned splits", "Songs where someone hasn't signed their share."],
  ["Songs with no splits at all", "Where nobody has written down who owns what."],
  ["Contracts left hanging", "Agreements sent but not signed, or still in draft."],
];

const STEPS = [
  ["Name your roster", "It takes a minute. Artists see the name on their invite."],
  ["Send each artist a link", "You make it here and send it however you already talk. It only works for the email you made it for."],
  ["They choose what you see", "Each artist keeps their own account and ticks what to share. They can change it or leave at any time."],
  ["Work down the list", "Every item comes with a message you can copy and send to the artist."],
];

const h2 = "font-display text-3xl font-bold text-ink sm:text-4xl";

export default function ForManagersPage() {
  const open = rosterEnabled();
  const selling = labelCheckoutEnabled();
  const seat = `$${LABEL_PRICE_CENTS / 100}`;
  const cta = open ? (
    <ButtonLink href="/signup?next=/app/label-os" size="lg">Create your roster</ButtonLink>
  ) : (
    <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Roster workspace: tell me when it opens")}`} className={buttonStyles("primary", "lg")}>Tell me when it opens</a>
  );

  return (
    <div className="bg-white">
      <section className="border-b border-line bg-parchment">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <Eyebrow>For managers and labels</Eyebrow>
            <h1 className="mt-4 text-balance font-display text-4xl font-bold leading-[1.08] text-ink sm:text-6xl">Know which artist needs you first.</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-soft">
              One list for your whole roster: splits that don&apos;t add up, missing codes, unsigned contracts and royalty deadlines, with the most urgent at the top.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {cta}
              <a href="#sharing" className={buttonStyles("secondary", "lg")}>What artists share</a>
            </div>
            <p className="mt-4 text-sm text-ink-soft">
              {open ? `Free for up to ${PILOT_SEATS} artists while we're in pilot. No card needed.` : "Not open yet. The song check on this page works now."}
            </p>
          </div>
          <SongCheck />
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-20 px-4 py-16 sm:px-6 sm:py-24">
        <section className="grid gap-8 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 className={h2}>What goes on the list</h2>
            <p className="mt-3 text-ink-soft">In this order, for every artist who shares their records with you.</p>
          </div>
          <ol className="divide-y divide-line border-y border-line">
            {CHECKS.map(([title, body], i) => (
              <li key={title} className="grid grid-cols-[2rem_1fr] gap-x-4 py-4 sm:grid-cols-[2rem_1fr_1.4fr]">
                <span className="font-display text-xl font-bold tabular-nums text-brand">{i + 1}</span>
                <h3 className="font-semibold text-ink">{title}</h3>
                <p className="col-start-2 text-sm leading-relaxed text-ink-soft sm:col-start-3">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="sharing" className="scroll-mt-24">
          <h2 className={h2}>The artist decides what you see</h2>
          <p className="mt-3 max-w-2xl text-ink-soft">Nothing is shared until they accept, and nothing is ticked for them. You can look at their records, not change them.</p>
          <dl className="mt-8 divide-y divide-line border-y border-line">
            {ROSTER_SCOPES.map((s) => (
              <div key={s} className="grid gap-2 py-5 sm:grid-cols-3 sm:gap-6">
                <dt className="font-semibold text-ink">{SCOPE_COPY[s].label}</dt>
                <dd className="text-sm leading-relaxed text-ink-soft">{SCOPE_COPY[s].shares}</dd>
                <dd className="text-sm leading-relaxed text-ink">{SCOPE_COPY[s].never}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section>
          <h2 className={h2}>How it works</h2>
          <ol className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="border-t-2 border-gold pt-4">
                <h3 className="font-display text-xl font-bold text-ink">{i + 1}. {title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-10 md:grid-cols-2">
          <div>
            <h2 className={h2}>Price</h2>
            <p className="mt-4 leading-relaxed text-ink-soft">
              {open ? `Your first ${PILOT_SEATS} artists are free while we're in pilot. ` : `When it opens, your first ${PILOT_SEATS} artists will be free during the pilot. `}
              {selling
                ? `For a bigger roster, the Label plan is ${seat} per artist seat per month, from ${LABEL_MIN_SEATS} seats. Buy seats from your roster page.`
                : `The Label plan for bigger rosters is planned at ${seat} per artist seat per month. It isn't on sale yet.`}
            </p>
          </div>
          <div>
            <h2 className={h2}>What it doesn&apos;t do</h2>
            <p className="mt-4 leading-relaxed text-ink-soft">
              It doesn&apos;t register songs, collect royalties, deliver music or message your artists. It doesn&apos;t replace your distributor, PRO, lawyer or accountant. It only knows what your artists have saved in Artispreneur.
            </p>
          </div>
        </section>

        <section className="rounded-[24px] bg-ink px-6 py-12 text-center sm:px-10">
          <h2 className="text-balance font-display text-3xl font-bold text-white sm:text-4xl">{open ? "Start with one artist." : "Want this for your roster?"}</h2>
          <p className="mx-auto mt-3 max-w-lg text-white/80">
            {open ? "Invite the one with the messiest paperwork and see what comes up." : "Send us an email and we'll tell you when the pilot opens."}
          </p>
          <div className="mt-7">{cta}</div>
        </section>
      </div>
    </div>
  );
}
