import Link from "next/link";
import EpkExamples from "@/components/marketing/EpkExamples";
import { SectionIntro } from "@/components/marketing/home/visuals";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Example EPKs · Real Artists, Real Press Kits",
  description:
    "Read real electronic press kits: Meriwether, Luh Kel and Pat Dia. Photo galleries, discography with release dates, social stats and booking contact. Tap any example to open the full EPK.",
  path: "/epks",
});

export default function EpksPage() {
  return (
    <main>
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro
            as="h1"
            chip="Example EPKs"
            title="Real artists."
            accent="Real press kits."
            body="Meriwether, Luh Kel and Pat Dia. Photo galleries, discography with release dates, social stats and booking contact. Tap any card to read the full EPK."
          />
          <EpkExamples />
        </div>
      </section>

      <section className="border-t border-[color:var(--hv-line)] py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Yours could be next.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[color:var(--hv-ink-soft)] sm:text-base">
            The agent researches you online, drafts the bio and discography,
            lays out your photos and press, and hands you a press kit like
            these.
          </p>
          <div className="mt-6">
            <Link
              href="/start"
              className="inline-flex items-center justify-center rounded-full bg-black px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Build your EPK
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
