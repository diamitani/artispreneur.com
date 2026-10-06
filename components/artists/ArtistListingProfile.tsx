import Link from "next/link";
import { ArrowLeft, CheckCircle, EnvelopeSimple, Globe, MapPin, PencilSimple } from "@phosphor-icons/react/dist/ssr";
import { LINK_KEYS, LINK_LABELS, type ArtistListing } from "@/lib/artist-listing-shared";
import ClaimListingPanel from "@/components/artists/ClaimListingPanel";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";

/** Public artist page. Shows only what the artist (or the operator import) actually provided. */
export default function ArtistListingProfile({
  artist,
  signedIn,
  isOwner,
}: {
  artist: ArtistListing;
  signedIn: boolean;
  isOwner: boolean;
}) {
  const links = LINK_KEYS.filter((key) => artist.links[key]);
  const initial = artist.name.trim().charAt(0).toUpperCase() || "A";

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      {ARTIST_DIRECTORY_LISTED ? (
        <Link href="/artists" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-brand">
          <ArrowLeft className="h-4 w-4" />All artists
        </Link>
      ) : null}

      {isOwner && !artist.isPublished ? (
        <p className="mt-4 rounded-ap border border-gold/40 bg-gold-soft px-4 py-3 text-sm text-ink" role="status">
          Only you can see this page right now. Turn on &ldquo;Show my page in the directory&rdquo; to publish it.
        </p>
      ) : null}

      <header className="mt-6 flex flex-col items-center gap-6 border-b border-line pb-8 text-center sm:flex-row sm:items-end sm:text-left">
        {artist.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- artist-supplied URL on any host
          <img src={artist.imageUrl} alt={artist.name} referrerPolicy="no-referrer" className="h-36 w-36 shrink-0 rounded-full border-4 border-brand/70 object-cover shadow-ap" />
        ) : (
          <div className="flex h-36 w-36 shrink-0 items-center justify-center rounded-full border-4 border-brand/70 bg-muted font-display text-5xl font-bold text-brand shadow-ap" aria-hidden="true">{initial}</div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{artist.name}</h1>
            {artist.status === "claimed" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800"><CheckCircle className="h-4 w-4" weight="fill" />Claimed</span>
            ) : null}
          </div>
          {artist.genre || artist.city ? (
            <p className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm font-semibold text-ink-soft sm:justify-start">
              {artist.genre ? <span>{artist.genre}</span> : null}
              {artist.city ? <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{artist.city}</span> : null}
            </p>
          ) : null}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
            {artist.bookingEmail ? (
              <a href={`mailto:${artist.bookingEmail}?subject=${encodeURIComponent(`Booking inquiry for ${artist.name}`)}`} className="inline-flex items-center gap-2 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-ap transition hover:bg-brand-deep">
                <EnvelopeSimple className="h-4 w-4" weight="bold" />Book {artist.name}
              </a>
            ) : null}
            {artist.websiteUrl ? (
              <a href={artist.websiteUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 rounded-ap border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-brand">
                <Globe className="h-4 w-4" />Website
              </a>
            ) : null}
            {isOwner ? (
              <Link href="/app/workspace?tab=record#public-page" className="inline-flex items-center gap-2 rounded-ap border border-brand px-4 py-2.5 text-sm font-semibold text-brand transition hover:bg-brand/5">
                <PencilSimple className="h-4 w-4" />Edit profile
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      <div className="mt-8 grid gap-8 md:grid-cols-[minmax(0,1fr)_16rem]">
        <section aria-labelledby="bio-heading">
          <h2 id="bio-heading" className="text-xs font-semibold uppercase tracking-wider text-brand">About</h2>
          {artist.bio ? (
            <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-ink-soft">{artist.bio}</p>
          ) : (
            <p className="mt-3 text-sm text-ink-faint">{isOwner ? "Add a short bio so people know who you are." : "No bio yet."}</p>
          )}
        </section>

        <aside className="space-y-6">
          {links.length > 0 ? (
            <section aria-labelledby="listen-heading">
              <h2 id="listen-heading" className="text-xs font-semibold uppercase tracking-wider text-brand">Listen &amp; follow</h2>
              <ul className="mt-3 space-y-2">
                {links.map((key) => (
                  <li key={key}>
                    <a href={artist.links[key]} target="_blank" rel="noopener noreferrer nofollow" className="block rounded-ap border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-brand hover:text-brand">
                      {LINK_LABELS[key]}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {artist.status === "unclaimed" && !isOwner ? <ClaimListingPanel slug={artist.slug} name={artist.name} signedIn={signedIn} /> : null}
        </aside>
      </div>
    </div>
  );
}
