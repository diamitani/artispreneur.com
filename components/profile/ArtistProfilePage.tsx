import Link from "next/link";
import {
  ArrowLeft,
  ArrowSquareOut,
  CheckCircle,
  EnvelopeSimple,
  FileText,
  Globe,
  LinkSimple,
  MapPin,
  MusicNotes,
  PencilSimple,
} from "@phosphor-icons/react/dist/ssr";
import { LINK_LABELS } from "../../lib/artist-listing-shared";
import { ARTIST_DIRECTORY_LISTED } from "../../lib/artist-directory-flag";
import ClaimListingPanel from "../artists/ClaimListingPanel";
import ProfileActions from "./ProfileActions";
import {
  artistKindLabel,
  moduleTitle,
  musicSubtypeLabel,
  orderedModuleKeys,
  presentLinks,
  proofFacts,
  type ArtistProfileView,
  type CompletenessView,
  type ProfileModuleKey,
} from "./profile-model";
import { modulesForSubtypes } from "./profile-phases";



/**
 * WS11 P1 public artist profile. Server rendered from the view model in
 * profile-model.ts: no client side data fetching for core content, media
 * boxes are fixed size so nothing shifts layout, and module order plus
 * framing resolve by the artist's music subtype.
 */
export default function ArtistProfilePage({
  view,
  signedIn,
  isOwner,
  completeness,
  referralUrl,
  pageUrl,
}: {
  view: ArtistProfileView;
  signedIn: boolean;
  isOwner: boolean;
  /** Owner only. Built from the WS4b POINT_ACTIONS table, never redefined here. */
  completeness?: CompletenessView | null;
  /** Owner only. Absolute invite link built with lib/referral.ts helpers. */
  referralUrl?: string;
  pageUrl: string;
}) {
  const links = presentLinks(view);
  const initial = view.name.trim().charAt(0).toUpperCase() || "A";
  const modules = orderedModuleKeys(view);
  const proof = proofFacts(view);
  const credits = view.tracks.filter((t) => t.credit);
  const subtypeModules = modulesForSubtypes(view.musicSubtypes);
  const hasBookingSection = Boolean(view.bookingEmail || isOwner);

  const renderModule = (key: ProfileModuleKey) => {
    switch (key) {
      case "music":
        return (
          <section key={key} aria-labelledby="music-heading" className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6">
            <h2 id="music-heading" className="text-xs font-semibold uppercase tracking-wider text-brand">{moduleTitle(view, key)}</h2>
            {view.tracks.length > 0 ? (
              <ul className="mt-4 divide-y divide-line">
                {view.tracks.map((track) => (
                  <li key={track.title} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-ap bg-brand/10 text-brand"><MusicNotes className="h-5 w-5" /></span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink">{track.title}</span>
                      {track.project ? <span className="block text-xs text-ink-soft">From {track.project}</span> : null}
                      {track.credit ? <span className="block text-xs text-ink-faint">{track.credit}</span> : null}
                      {track.url ? (
                        <a href={track.url} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">Listen <ArrowSquareOut className="h-3 w-3" /></a>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink-faint">{isOwner ? "Add tracks from your catalog and they will appear here." : "No music posted yet."}</p>
            )}
          </section>
        );
      case "epk":
        return (
          <section key={key} aria-labelledby="epk-heading" className="rounded-ap border border-brand/40 bg-brand/5 p-5 shadow-ap sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Revenue anchor</p>
            <h2 id="epk-heading" className="mt-1 font-display text-xl font-bold text-ink">{moduleTitle(view, key)}</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
              An EPK built from this artist&apos;s own catalog: songs, credits, and links, verified against what the artist supplied.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {view.epkSlug ? (
                <Link href={`/epk/${view.epkSlug}`} className="inline-flex items-center gap-2 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-ap transition hover:bg-brand-deep">
                  <FileText className="h-4 w-4" /> View the EPK for {view.name}
                </Link>
              ) : isOwner ? (
                <Link href="/app/epk" className="inline-flex items-center gap-2 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-ap transition hover:bg-brand-deep">
                  <FileText className="h-4 w-4" /> Build your EPK
                </Link>
              ) : (
                <span className="text-sm text-ink-soft">No public EPK yet. Ask the artist for their press kit.</span>
              )}
            </div>
          </section>
        );
      case "credits":
        if (credits.length === 0) return null;
        return (
          <section key={key} aria-labelledby="credits-heading" className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6">
            <h2 id="credits-heading" className="text-xs font-semibold uppercase tracking-wider text-brand">{moduleTitle(view, key)}</h2>
            <ul className="mt-3 space-y-2">
              {credits.map((track) => (
                <li key={track.title} className="text-sm text-ink-soft">
                  <span className="font-semibold text-ink">{track.title}</span>: {track.credit}
                </li>
              ))}
            </ul>
          </section>
        );
      case "booking":
        if (!view.bookingEmail && !isOwner) return null;
        return (
          <section key={key} aria-labelledby="booking-heading" className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6">
            <h2 id="booking-heading" className="text-xs font-semibold uppercase tracking-wider text-brand">{moduleTitle(view, key)}</h2>
            {view.bookingEmail ? (
              <div className="mt-3">
                <p className="text-sm text-ink-soft">For bookings and inquiries, contact the artist directly.</p>
                <a href={`mailto:${view.bookingEmail}?subject=${encodeURIComponent(`Booking inquiry for ${view.name}`)}`} className="mt-3 inline-flex items-center gap-2 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-ap transition hover:bg-brand-deep">
                  <EnvelopeSimple className="h-4 w-4" weight="bold" /> Book {view.name}
                </a>
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-faint">Add a booking email in your profile editor and the booking button appears here.</p>
            )}
          </section>
        );
      case "about":
        return (
          <section key={key} aria-labelledby="about-heading" className="rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6">
            <h2 id="about-heading" className="text-xs font-semibold uppercase tracking-wider text-brand">{moduleTitle(view, key)}</h2>
            {view.bio ? (
              <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-ink-soft">{view.bio}</p>
            ) : (
              <p className="mt-3 text-sm text-ink-faint">{isOwner ? "Add a short bio so people know who you are." : "No bio yet."}</p>
            )}
          </section>
        );
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      {ARTIST_DIRECTORY_LISTED ? (
        <Link href="/artists" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand">
          <ArrowLeft className="h-4 w-4" /> All artists
        </Link>
      ) : null}

      {isOwner && !view.isPublished ? (
        <p className="mt-4 rounded-ap border border-gold/40 bg-gold-soft px-4 py-3 text-sm text-ink" role="status">
          Only you can see this page right now. Turn on public visibility in the profile editor to publish it.
        </p>
      ) : null}

      <header id="overview" className="mt-6 overflow-hidden rounded-ap border border-line bg-card shadow-ap">
        <div className="relative h-32 bg-gradient-to-br from-brand-deep via-brand to-gold bg-cover bg-center sm:h-44" style={view.imageUrl ? { backgroundImage: `url(${view.imageUrl})` } : undefined} aria-hidden="true">
          <div className="absolute inset-0 bg-gradient-to-br from-brand-deep/85 via-brand/60 to-gold/70" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(255,255,255,0.35),transparent_45%),radial-gradient(circle_at_85%_80%,rgba(255,255,255,0.25),transparent_40%)]" />
        </div>
        <div className="px-5 pb-6 sm:px-8">
          <div className="relative -mt-14 flex flex-col items-center gap-5 text-center sm:-mt-16 sm:flex-row sm:items-end sm:text-left">
            {view.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- artist supplied URL on any host, same pattern as ArtistListingProfile
              <img src={view.imageUrl} alt={view.name} width={128} height={128} referrerPolicy="no-referrer" className="aspect-square h-28 w-28 shrink-0 rounded-full border-4 border-card bg-card object-cover shadow-ap sm:h-32 sm:w-32" />
            ) : (
              <div className="flex aspect-square h-28 w-28 shrink-0 items-center justify-center rounded-full border-4 border-card bg-muted font-display text-5xl font-bold text-brand shadow-ap sm:h-32 sm:w-32" aria-hidden="true">{initial}</div>
            )}
            <div className="min-w-0 flex-1 sm:pb-1">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{view.name}</h1>
                {view.status === "claimed" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"><CheckCircle className="h-4 w-4" weight="fill" /> Claimed</span>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-ink-soft">Not yet claimed</span>
                )}
              </div>
              <p className="mt-2 flex items-center justify-center gap-1.5 sm:justify-start">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/5 px-3 py-1 text-xs font-semibold text-brand">
                  <LinkSimple className="h-3.5 w-3.5" /> artispreneur.com/@{view.slug}
                </span>
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start" aria-label="Artist type">
                <span className="rounded-full border border-brand/40 bg-brand/5 px-2.5 py-1 text-xs font-semibold text-brand">{artistKindLabel(view.artistKind)}</span>
                {view.musicSubtypes.map((subtype) => (
                  <span key={subtype} className="rounded-full border border-line bg-card px-2.5 py-1 text-xs font-semibold text-ink-soft">{musicSubtypeLabel(subtype)}</span>
                ))}
                {view.genre ? <span className="rounded-full border border-line bg-card px-2.5 py-1 text-xs font-semibold text-ink-soft">{view.genre}</span> : null}
              </div>
              {view.city ? (
                <p className="mt-2 flex items-center justify-center gap-1 text-sm font-semibold text-ink-soft sm:justify-start"><MapPin className="h-4 w-4" /> {view.city}</p>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-end sm:pb-1">
              {view.websiteUrl ? (
                <a href={view.websiteUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 rounded-ap border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-brand">
                  <Globe className="h-4 w-4" /> Website
                </a>
              ) : null}
              {isOwner ? (
                <Link href="/app/workspace?tab=record#public-page" className="inline-flex items-center gap-2 rounded-ap border border-brand px-4 py-2.5 text-sm font-semibold text-brand transition hover:bg-brand/5">
                  <PencilSimple className="h-4 w-4" /> Edit profile
                </Link>
              ) : null}
            </div>
          </div>
        </div>
        <nav className="flex overflow-x-auto border-t border-line bg-[#fcfbf8] px-5 sm:px-8" aria-label="Artist profile sections">
          <a href="#overview" className="shrink-0 border-b-2 border-brand px-3 py-3 text-xs font-bold text-brand">Overview</a>
          <a href="#music-heading" className="shrink-0 border-b-2 border-transparent px-3 py-3 text-xs font-semibold text-ink-soft hover:text-brand">Music</a>
          <a href="#about-heading" className="shrink-0 border-b-2 border-transparent px-3 py-3 text-xs font-semibold text-ink-soft hover:text-brand">About</a>
          {hasBookingSection ? <a href="#booking-heading" className="shrink-0 border-b-2 border-transparent px-3 py-3 text-xs font-semibold text-ink-soft hover:text-brand">Booking</a> : null}
        </nav>
      </header>

      {proof.length > 0 ? (
        <section aria-labelledby="proof-heading" className="mt-8 rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6">
          <h2 id="proof-heading" className="text-xs font-semibold uppercase tracking-wider text-brand">Proof, with sources</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {proof.map((fact) => (
              <li key={`${fact.label}-${fact.value}`} className="rounded-ap bg-muted/50 px-4 py-3">
                <span className="block text-xs font-semibold uppercase tracking-wide text-ink-faint">{fact.label}</span>
                <span className="mt-1 block text-sm font-semibold text-ink">{fact.value}</span>
                <span className="mt-1 block text-xs text-ink-faint">Source: {fact.source}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-6">
        <ProfileActions pageUrl={pageUrl} artistName={view.name} signedIn={signedIn} referralUrl={referralUrl} />
      </div>

      <div className="mt-8 grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="space-y-8">{modules.map(renderModule)}</div>
        <aside className="space-y-6">
          {links.length > 0 ? (
            <section aria-labelledby="listen-heading" className="rounded-ap border border-line bg-card p-5 shadow-ap">
              <h2 id="listen-heading" className="text-xs font-semibold uppercase tracking-wider text-brand">Listen and follow</h2>
              <ul className="mt-3 space-y-2">
                {links.map(({ key, url }) => (
                  <li key={key}>
                    <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="block rounded-ap border border-line bg-bg px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand">
                      {LINK_LABELS[key]}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {view.metrics.length > 0 ? (
            <section aria-labelledby="metrics-heading" className="rounded-ap border border-line bg-card p-5 shadow-ap">
              <h2 id="metrics-heading" className="text-xs font-semibold uppercase tracking-wider text-brand">Numbers</h2>
              <ul className="mt-3 space-y-3">
                {view.metrics.map((metric) => (
                  <li key={metric.label}>
                    <span className="block text-sm font-semibold text-ink">{metric.value}</span>
                    <span className="block text-xs text-ink-soft">{metric.label}</span>
                    <span className="block text-xs text-ink-faint">Source: {metric.source}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {view.status === "unclaimed" && !isOwner ? <ClaimListingPanel slug={view.slug} name={view.name} signedIn={signedIn} /> : null}
        </aside>
      </div>

      {isOwner && completeness ? (
        <section aria-labelledby="completeness-heading" className="mt-10 rounded-ap border border-line bg-card p-5 shadow-ap sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="completeness-heading" className="font-display text-xl font-bold text-ink">Profile completeness</h2>
            <p className="text-sm font-semibold text-ink-soft">
              {completeness.earnedPoints} of {completeness.possiblePoints} points earned
            </p>
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            Points come from building out this profile and apply as a discount on the All-Access monthly plan at checkout.
          </p>
          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={completeness.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Profile completeness">
            <div className="h-full rounded-full bg-brand" style={{ width: `${completeness.percent}%` }} />
          </div>
          <p className="mt-2 text-xs text-ink-faint">{completeness.percent} percent complete, {completeness.doneCount} of {completeness.totalCount} steps done.</p>
          {referralUrl ? (
            <p className="mt-4 text-sm text-ink-soft">
              Your invite link: <span className="break-all font-semibold text-ink">{referralUrl}</span>. Artists who join through it earn you account credit. Use the copy button near the top of this page.
            </p>
          ) : null}
          {completeness.missing.length > 0 ? (
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-ink">Still missing</h3>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {completeness.missing.map((action) => (
                  <li key={action.id} className="flex items-start justify-between gap-3 rounded-ap bg-muted/50 px-3 py-2">
                    <span>
                      <span className="block text-sm font-semibold text-ink">{action.label}</span>
                      <span className="block text-xs text-ink-faint">{action.hint}</span>
                    </span>
                    <span className="shrink-0 text-xs font-bold text-brand">{action.points} pts</span>
                  </li>
                ))}
              </ul>
              <Link href="/app/workspace?tab=record#public-page" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:underline">
                <PencilSimple className="h-4 w-4" /> Open the profile editor
              </Link>
            </div>
          ) : (
            <p className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle className="h-4 w-4" weight="fill" /> Every profile step is complete.</p>
          )}
          {subtypeModules.length > 0 ? (
            <div className="mt-6 border-t border-line pt-5">
              <h3 className="text-sm font-semibold text-ink">Coming in a later phase, matched to your artist type</h3>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {subtypeModules.map((mod) => (
                  <li key={mod.key} className="rounded-ap bg-muted/50 px-3 py-2">
                    <span className="block text-sm font-semibold text-ink">{mod.title}</span>
                    <span className="block text-xs text-ink-faint">{mod.summary} Phase {mod.phase}.</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-ink-faint">Your profile feed (posts, activity, and news mentions) also arrives in a later phase. Nothing here is live yet.</p>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
