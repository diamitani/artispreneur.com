import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EPK_META, EPK_SLUGS, isEpkSlug, SAMPLE_ARTIST } from "@/lib/epk/sample-artist";
import ArtistPublicProfile from "@/components/epk/ArtistPublicProfile";

/**
 * Live EPK proof (AP-QW-1).
 * Canonical public URLs: /epk/general · /epk/booking · /epk/partnerships · /epk/profile
 */

type Props = { params: { slug: string } };

export function generateStaticParams() {
  return EPK_SLUGS.map((slug) => ({ slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  if (!isEpkSlug(params.slug)) return { title: "EPK not found" };
  const meta = EPK_META[params.slug];
  return {
    title: meta.title,
    description: meta.description,
    robots: { index: false, follow: true },
  };
}

export default function EpkPage({ params }: Props) {
  if (!isEpkSlug(params.slug)) notFound();

  const meta = EPK_META[params.slug];

  if (params.slug === "profile") {
    return (
      <ArtistPublicProfile
        name="Jay Rivers"
        genre="R&B"
        city="Chicago"
        bio="Jay Rivers is a genre-blending R&B artist from Chicago whose music explores love, loss, and growth. With soulful vocals and raw storytelling, he creates songs that speak to the heart and soul."
        monthlyListeners="24.8K"
        listenersDelta="+18%"
        verified={true}
        featuredTrack={{
          title: "Late Nights",
          duration: "3:42",
        }}
      />
    );
  }

  return (
    <>
      <span className="sr-only">
        Sample artist: {SAMPLE_ARTIST.name} · template: {params.slug} · {meta.title}
      </span>
      <iframe
        src={`/epk-showcase/${params.slug}.html`}
        title={meta.title}
        className="fixed inset-0 h-screen w-screen border-0"
        sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      />
    </>
  );
}
