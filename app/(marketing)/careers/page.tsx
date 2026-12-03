import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import { BRAND } from "@/lib/brand";
import { CONTACT_EMAIL } from "@/lib/contact";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Careers · Art Means Business",
  description:
    "Work on Artispreneur: the system of record for every independent music career. Our mission, our values, and how to reach us.",
  path: "/careers",
});

export default function CareersPage() {
  return (
    <div className="bg-white text-ink">
      <section className="border-b border-line bg-white py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="ap-eyebrow">Careers</p>
            <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-6xl">
              {BRAND.tagline}
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-ink-soft">
              {BRAND.positioning}
            </p>
          </div>
        </div>
      </section>

      <section className="border-b border-line py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-bold text-ink">How we work</h2>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-ink-soft">
            {BRAND.promise.body} Five values decide what we ship:
          </p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {BRAND.values.map((v) => (
              <div key={v.name} className="rounded-2xl border border-line bg-white p-6">
                <h3 className="font-display text-xl text-ink">{v.name}</h3>
                <p className="mt-1 text-sm font-semibold text-brand">{v.line}</p>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h2 className="font-display text-3xl font-bold text-ink">Working here</h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              Artispreneur is a small team and hires slowly. When a role opens we say so
              plainly and reach out directly — there is no standing list of openings on
              this page, and nothing here is a posting. If you want to build the business
              side of music with us, email{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-brand hover:underline">
                {CONTACT_EMAIL}
              </a>{" "}
              with what you would own and the work you are proudest of.
            </p>
            <Link
              href="/about"
              className="mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-deep"
            >
              More about Artispreneur <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
