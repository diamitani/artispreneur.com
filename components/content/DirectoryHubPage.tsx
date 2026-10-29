import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { AdSlot } from "@/components/content/AdSlot";
import {
  AnswerBlock,
  Breadcrumbs,
  EntitySchema,
  MoneyCta,
} from "@/components/content/blocks";
import { NewsletterBlock } from "@/components/content/NewsletterBlock";
import {
  ALL_DIRECTORY_HUBS,
  hubPath,
  type DirectoryHub,
} from "@/lib/seo/directory-hubs";
import { absoluteUrl } from "@/lib/seo/site";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";

function hubJsonLd(hub: DirectoryHub) {
  const kindLabel =
    hub.kind === "category"
      ? "Directory category"
      : hub.kind === "genre"
        ? "Genre contacts"
        : "City contacts";
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${hub.name} in the Artispreneur Industry Directory`,
    url: absoluteUrl(hubPath(hub)),
    description: hub.answer,
    isPartOf: { "@type": "WebSite", name: "Artispreneur", url: absoluteUrl("/") },
    about: { "@type": "Thing", name: kindLabel },
  };
}

function faqJsonLd(hub: DirectoryHub) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: hub.faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export function DirectoryHubPage({ hub }: { hub: DirectoryHub }) {
  const siblings = ALL_DIRECTORY_HUBS.filter(
    (h) => h.kind === hub.kind && h.slug !== hub.slug,
  ).slice(0, 4);
  const browseLabel =
    hub.countLabel != null
      ? `Browse ${hub.countLabel} ${hub.name.toLowerCase()} in the directory`
      : `Browse ${hub.name.toLowerCase()} in the directory`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <EntitySchema />
      <JsonLd data={hubJsonLd(hub)} />
      <JsonLd data={faqJsonLd(hub)} />
      <Breadcrumbs
        items={[
          { name: "Directory", path: "/directory" },
          {
            name:
              hub.kind === "category"
                ? "Categories"
                : hub.kind === "genre"
                  ? "Genres"
                  : "Cities",
            path: "/directory",
          },
          { name: hub.name, path: hubPath(hub) },
        ]}
      />

      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">
        Industry directory of {DIRECTORY_TOTAL_LABEL} contacts
      </p>
      <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">
        {hub.name}
      </h1>

      <div className="mt-6">
        <AnswerBlock>{hub.answer}</AnswerBlock>
      </div>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold text-ink">
          What {hub.name.toLowerCase()} do, and what they look for
        </h2>
        <p className="mt-3 leading-relaxed text-ink-soft">{hub.whatTheyDo}</p>
        <Link
          href={hub.directoryHref}
          className="mt-5 inline-flex rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-deep"
        >
          {browseLabel}
        </Link>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-ink">
          How to pitch {hub.name.toLowerCase()}
        </h2>
        <ol className="mt-4 list-decimal space-y-3 pl-6 text-ink-soft">
          {hub.pitchSteps.map((step) => (
            <li key={step.slice(0, 32)} className="leading-relaxed">
              {step}
            </li>
          ))}
        </ol>
        <h3 className="mt-8 font-display text-xl font-bold text-ink">
          Mistakes that end the conversation
        </h3>
        <ul className="mt-3 list-disc space-y-2 pl-6 text-ink-soft">
          {hub.mistakes.map((m) => (
            <li key={m.slice(0, 32)} className="leading-relaxed">
              {m}
            </li>
          ))}
        </ul>
      </section>

      <AdSlot surface="directory" house="directory" slot="hub-inline" />

      <MoneyCta
        eyebrow="Do it with a service"
        title={hub.skill.label}
        body="Artispreneur services pair you with an agent guided workflow that drafts, checks, and sends the work with you. Free to start with an account."
        href={hub.skill.href}
        cta="See the service"
      />

      <section className="mt-4 rounded-ap border border-line bg-elevated p-6 sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
          Learn the craft
        </p>
        <h2 className="mt-2 font-display text-2xl font-bold text-ink">
          {hub.course.label}
        </h2>
        <p className="mt-2 text-ink-soft">
          A free Academy course with the video up top and the full written
          lesson underneath. Start the first lesson free.
        </p>
        <Link
          href={`/academy/${hub.course.slug}`}
          className="mt-4 inline-block font-semibold text-brand hover:underline"
        >
          Start the free course
        </Link>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-2xl font-bold text-ink">
          Questions artists ask about {hub.name.toLowerCase()}
        </h2>
        <div className="mt-4 space-y-6">
          {hub.faq.map((f) => (
            <div key={f.q}>
              <h3 className="font-semibold text-ink">{f.q}</h3>
              <p className="mt-1 leading-relaxed text-ink-soft">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {siblings.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-ink">
            More directory hubs
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {siblings.map((s) => (
              <li key={s.slug}>
                <Link
                  href={hubPath(s)}
                  className="block rounded-ap border border-line bg-elevated p-4 font-medium text-ink transition hover:border-brand"
                >
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <NewsletterBlock />
    </div>
  );
}
