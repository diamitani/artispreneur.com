import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { NewsletterBlock } from "@/components/content/NewsletterBlock";
import { Breadcrumbs, EntitySchema, MoneyCta } from "@/components/content/blocks";
import {
  PRESS_BOILERPLATE,
  PRESS_CONTACT_EMAIL,
  formatPressDate,
  type PressBlock,
} from "@/lib/press/articles";
import { LATEST_BRIEF, briefReleaseHref } from "@/lib/press/brief";
import { absoluteUrl, pageMetadata, SITE_URL } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "The Artispreneur Brief | Press updates for musicians",
  description: LATEST_BRIEF.description,
  path: LATEST_BRIEF.path,
  type: "article",
  publishedTime: LATEST_BRIEF.date,
  modifiedTime: LATEST_BRIEF.date,
});

function Block({ block }: { block: PressBlock }) {
  if (block.type === "h2") return <h2 className="mt-10 font-display text-2xl font-bold text-ink">{block.text}</h2>;
  if (block.type === "quote")
    return (
      <blockquote className="mt-8 border-l-4 border-gold bg-gold-soft/40 px-6 py-5">
        <p className="font-display text-xl leading-relaxed text-ink">&ldquo;{block.text}&rdquo;</p>
        <footer className="mt-3 text-sm text-ink-soft">&mdash; {block.attribution}</footer>
      </blockquote>
    );
  if (block.type === "ul")
    return (
      <ul className="mt-4 list-disc space-y-2 pl-6 text-ink-soft">
        {block.items.map((item) => (
          <li key={item.slice(0, 40)} className="leading-relaxed">
            {item}
          </li>
        ))}
      </ul>
    );
  if (block.type === "code")
    return (
      <pre className="mt-4 overflow-x-auto rounded-xl border border-line bg-card p-4 text-sm text-ink">
        <code>{block.text}</code>
      </pre>
    );
  return <p className="mt-4 leading-relaxed text-ink-soft">{block.text}</p>;
}

export default function PressNewsletterPage() {
  const issue = LATEST_BRIEF;
  const url = absoluteUrl(issue.path);
  const releaseHref = briefReleaseHref(issue);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <EntitySchema />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": ["NewsArticle", "Article"],
          headline: issue.title,
          description: issue.description,
          datePublished: issue.date,
          dateModified: issue.date,
          mainEntityOfPage: { "@type": "WebPage", "@id": url },
          url,
          image: [absoluteUrl("/og-default.png")],
          inLanguage: "en-US",
          articleSection: "The Artispreneur Brief",
          author: { "@id": `${SITE_URL}/#patrick-diamitani` },
          publisher: {
            "@id": `${SITE_URL}/#organization`,
            "@type": "Organization",
            name: "Artispreneur",
            logo: {
              "@type": "ImageObject",
              url: absoluteUrl("/artispreneur_logo_primary.png"),
            },
          },
        }}
      />
      <Breadcrumbs
        items={[
          { name: "Press", path: "/press" },
          { name: "The Artispreneur Brief", path: issue.path },
        ]}
      />
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand">The Artispreneur Brief</p>
      <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">{issue.title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">
        Press updates from Artispreneur, the premier business platform for musicians.
      </p>
      <p className="mt-4 text-sm text-ink-faint">
        Artispreneur · <time dateTime={issue.date}>{formatPressDate(issue.date)}</time>
      </p>

      <p className="mt-6 rounded-ap border border-gold bg-gold-soft/40 p-6 text-lg leading-relaxed text-ink">{issue.summary}</p>

      <article>
        {issue.blocks.map((block, i) => (
          <Block key={i} block={block} />
        ))}
      </article>

      <p className="mt-8">
        <Link href={releaseHref} className="font-semibold text-brand hover:underline">
          Read the full December 12, 2026 press release
        </Link>
      </p>

      <NewsletterBlock
        heading="Subscribe to The Artispreneur Brief"
        body="Get press releases and product updates from Artispreneur, the premier business platform for musicians. One email when a new issue ships. Unsubscribe any time."
      />

      <MoneyCta
        eyebrow="For independent artists"
        title="Get your step-by-step artist plan"
        body="Answer 3 quick questions and get a to-do list for the business side of your music. Free, no card needed."
        href="/intake"
        cta="Start free"
      />

      <section className="rounded-ap border border-line bg-card p-6">
        <h2 className="font-display text-xl font-bold text-ink">About Artispreneur</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{PRESS_BOILERPLATE}</p>
        <p className="mt-3 text-sm text-ink-soft">
          Press contact:{" "}
          <a href={`mailto:${PRESS_CONTACT_EMAIL}`} className="font-semibold text-brand hover:underline">
            {PRESS_CONTACT_EMAIL}
          </a>{" "}
          · <Link href="/press#press-kit" className="font-semibold text-brand hover:underline">Press kit</Link>
        </p>
      </section>
    </div>
  );
}
