import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRequestUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { getArtistBySlug, userOwnsSlug } from "@/lib/artist-listings";
import { isEpkSlug } from "@/lib/epk/public-epks";
import { ARTIST_DIRECTORY_LISTED } from "@/lib/artist-directory-flag";
import { DEFAULT_OG_IMAGE, absoluteUrl, SITE_URL } from "@/lib/seo/site";
import ArtistProfilePage from "@/components/profile/ArtistProfilePage";
import {
  buildProfileView,
  completenessForView,
  type ArtistProfileView,
  type CompletenessView,
} from "@/components/profile/profile-model";
import { getSeedProfile } from "@/components/profile/showcase-seed";

type Props = { params: { slug: string } };

/**
 * Canonical public artist page: /artists/<slug>. The singular
 * /artist/<slug> route redirects here. Data flow: the artist catalogue
 * sources the spine reads (artist_listings for the public record today,
 * catalog tracks and the EPK registry as extras) are shaped server side
 * into one view model, so the page renders with no client side fetch.
 */
// Reads the signed-in viewer (to show owner tools), so render per request.
export const dynamic = "force-dynamic";

async function loadView(slug: string, viewerId?: string | null): Promise<ArtistProfileView | null> {
  const listing = await getArtistBySlug(slug, viewerId);
  if (listing) {
    return buildProfileView(listing, {
      epkSlug: isEpkSlug(slug) ? slug : undefined,
    });
  }
  // Seed fallback: lets the showcase profile render before a database
  // row exists. A real claimed row for the same slug always wins above.
  return getSeedProfile(slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const view = await loadView(params.slug);
  if (!view) return { title: "Artist not found", robots: { index: false } };
  const bits = [view.genre, view.city].filter(Boolean).join(" · ");
  const title = `${view.name}${bits ? ` — ${bits}` : ""}`;
  const description = view.bio ? view.bio.slice(0, 160) : `${view.name} on Artispreneur.`;
  // Vanity URL is the public face and the canonical (Patrick,
  // 2026-10-23): /@<slug>. /artists/<slug> stays the working route.
  const url = absoluteUrl(`/@${view.slug}`);
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: ARTIST_DIRECTORY_LISTED ? undefined : { index: false, follow: false },
    openGraph: {
      type: "profile",
      siteName: "Artispreneur",
      title,
      description,
      url,
      images: view.imageUrl ? [{ url: view.imageUrl, alt: view.name }] : [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [view.imageUrl || DEFAULT_OG_IMAGE.url],
    },
  };
}

export default async function ArtistSlugPage({ params }: Props) {
  const viewer = isSupabaseConfigured() ? await getRequestUser() : null;
  const view = await loadView(params.slug, viewer?.id);
  if (!view) notFound();

  const isOwner = viewer ? await userOwnsSlug(viewer.id, view.slug) : false;

  let completeness: CompletenessView | null = null;
  let referralUrl: string | undefined;
  if (isOwner && viewer) {
    // Completeness and points come from the WS4b table in lib/points.ts.
    // When the points ledger is unavailable, fall back to the same table
    // computed purely from the listing so the meter never invents data.
    try {
      const { syncPointsAndBalance } = await import("@/lib/points");
      const summary = await syncPointsAndBalance(viewer.id);
      if (summary) {
        const done = new Set(summary.completedActionIds);
        const { POINT_ACTIONS, MAX_EARNABLE_POINTS, pointsForActions } = await import("@/lib/points");
        completeness = {
          percent: Math.round((summary.actions.filter((a) => a.done).length / Math.max(1, summary.actions.length)) * 100),
          doneCount: summary.actions.filter((a) => a.done).length,
          totalCount: summary.actions.length,
          earnedPoints: pointsForActions(summary.completedActionIds),
          possiblePoints: MAX_EARNABLE_POINTS,
          completed: POINT_ACTIONS.filter((a) => done.has(a.id)),
          missing: POINT_ACTIONS.filter((a) => !done.has(a.id)),
        };
      }
    } catch {
      completeness = null;
    }
    if (!completeness) completeness = completenessForView(view);
    try {
      const { ensureReferralCode, referralLinkForCode } = await import("@/lib/referral");
      const code = await ensureReferralCode(viewer.id);
      if (code) referralUrl = referralLinkForCode(code, SITE_URL);
    } catch {
      referralUrl = undefined;
    }
  }

  return (
    <ArtistProfilePage
      view={view}
      signedIn={Boolean(viewer)}
      isOwner={isOwner}
      completeness={completeness}
      referralUrl={referralUrl}
      pageUrl={absoluteUrl(`/artists/${view.slug}`)}
    />
  );
}
