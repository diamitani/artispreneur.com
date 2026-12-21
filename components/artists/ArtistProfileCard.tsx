import Link from "next/link";
import type { PublicArtistProfile } from "@/lib/talent-index/artist-directory";

/** Directory card: verified image when present, initials placeholder otherwise. */
export default function ArtistProfileCard({ profile }: { profile: PublicArtistProfile }) {
  return (
    <article className="overflow-hidden rounded-ap border border-line bg-elevated transition hover:border-brand">
      <Link href={profile.profileHref} className="block">
        {profile.imageUrl ? (
          // Source image URLs are external and unverified for next/image domains.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.imageUrl} alt="" loading="lazy" className="h-44 w-full object-cover" />
        ) : (
          <div aria-hidden="true" className="flex h-44 w-full items-center justify-center bg-black font-display text-5xl font-bold text-[#EAB300]">
            {profile.initials}
          </div>
        )}
        <div className="p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
            {profile.claimed ? "Claimed artist" : "Artist listing"}
          </p>
          <h3 className="mt-1 font-display text-2xl font-bold text-ink">{profile.name}</h3>
          <p className="mt-1 text-sm text-ink-soft">{profile.location ?? "Location not listed"}</p>
          {profile.genres.length > 0 ? (
            <p className="mt-2 text-sm text-ink-soft">{profile.genres.join(" · ")}</p>
          ) : null}
          {profile.followers ? (
            <p className="mt-2 text-sm font-semibold text-ink">
              {profile.followers.toLocaleString("en-US")} followers
            </p>
          ) : null}
          {profile.links.length > 0 ? (
            <p className="mt-2 text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">
              {profile.links.map((l) => l.label).join(" · ")}
            </p>
          ) : null}
        </div>
      </Link>
      {!profile.claimed ? (
        <div className="border-t border-line px-5 py-3">
          <Link href={profile.claimHref} className="text-sm font-semibold text-brand hover:underline">
            Is this you? Claim this listing
          </Link>
        </div>
      ) : null}
    </article>
  );
}
