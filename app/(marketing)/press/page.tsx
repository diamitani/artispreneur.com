import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { NewsletterBlock } from "@/components/content/NewsletterBlock";
import { Breadcrumbs, EntitySchema } from "@/components/content/blocks";
import {
  PRESS_BOILERPLATE,
  PRESS_CONTACT_EMAIL,
  PRESS_LOGO_PATH,
  formatPressDate,
  pressArticlesByDate,
} from "@/lib/press/articles";
import { LATEST_BRIEF, briefReleaseHref } from "@/lib/press/brief";
import { MCP_DEMO_VIDEO_URL } from "@/lib/integrations";
import { absoluteUrl, pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Press | Artispreneur News, Announcements and Press Kit",
  description:
    "Press releases and The Artispreneur Brief from the premier business platform for musicians, plus the press kit: boilerplate, logo, and press contact.",
  path: "/press",
});

export default function PressIndex() {
  const articles = pressArticlesByDate();
  return (
    <div className="ap-aurora">
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <EntitySchema />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Artispreneur Press",
          itemListElement: articles.map((a, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: absoluteUrl(`/press/${a.slug}`),
            name: a.title,
          })),
        }}
      />
      <Breadcrumbs items={[{ name: "Press", path: "/press" }]} />
      <h1 className="font-display text-4xl font-bold leading-tight text-ink sm:text-5xl">Press</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">
        Announcements from Artispreneur, the premier business platform for musicians. Read the releases, or subscribe to The Artispreneur Brief for press updates by email.
      </p>
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
        <a href="#newsletter" className="text-brand hover:underline">The Artispreneur Brief</a>
        <a href="#press-kit" className="text-brand hover:underline">Press kit</a>
      </p>

      <section aria-labelledby="press-articles" className="mt-10">
        <h2 id="press-articles" className="sr-only">Articles</h2>
        <ul className="space-y-6">
          {articles.map((a) => (
            <li key={a.slug} className="ap-card ap-card-interactive p-6 sm:p-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
                {a.kind} · <time dateTime={a.date}>{formatPressDate(a.date)}</time>
              </p>
              <h3 className="mt-2 font-display text-2xl font-bold text-ink">
                <Link href={`/press/${a.slug}`} className="hover:text-brand">
                  {a.title}
                </Link>
              </h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{a.description}</p>
              <Link href={`/press/${a.slug}`} className="mt-3 inline-block font-semibold text-brand hover:underline">
                Read the article
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="newsletter" aria-labelledby="brief-heading" className="ap-card mt-14 scroll-mt-20 p-6 sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">The Artispreneur Brief</p>
        <h2 id="brief-heading" className="mt-2 font-display text-3xl font-bold text-ink">Newsletter and press updates</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-ink-soft">
          The Brief is how musicians and journalists follow Artispreneur, the premier business platform for musicians. Each issue carries a company announcement. The latest one is the December 12, 2026 press release.
        </p>
        <article className="mt-6 rounded-ap border border-line bg-elevated p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
            Latest issue · <time dateTime={LATEST_BRIEF.date}>{formatPressDate(LATEST_BRIEF.date)}</time>
          </p>
          <h3 className="mt-2 font-display text-2xl font-bold text-ink">
            <Link href={LATEST_BRIEF.path} className="hover:text-brand">
              {LATEST_BRIEF.title}
            </Link>
          </h3>
          <p className="mt-2 leading-relaxed text-ink-soft">{LATEST_BRIEF.description}</p>
          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
            <Link href={LATEST_BRIEF.path} className="font-semibold text-brand hover:underline">
              Read this issue
            </Link>
            <Link href={briefReleaseHref()} className="font-semibold text-brand hover:underline">
              Read the press release
            </Link>
          </div>
        </article>
      </section>

      <NewsletterBlock
        heading="Subscribe to The Artispreneur Brief"
        body="Press releases and product updates from Artispreneur, the premier business platform for musicians. One email when a new issue ships. Unsubscribe any time."
      />

      <section id="press-kit" aria-labelledby="press-kit-heading" className="ap-card mt-14 scroll-mt-20 p-6 sm:p-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">For journalists and partners</p>
        <h2 id="press-kit-heading" className="mt-2 font-display text-3xl font-bold text-ink">Press kit</h2>

        <h3 className="mt-6 font-semibold text-ink">About Artispreneur</h3>
        <p className="mt-2 leading-relaxed text-ink-soft">{PRESS_BOILERPLATE}</p>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Company</dt>
            <dd className="mt-1 text-ink">Artispreneur, Inc. (Iowa)</dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Founder</dt>
            <dd className="mt-1 text-ink">Patrick Diamitani</dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Press contact</dt>
            <dd className="mt-1">
              <a href={`mailto:${PRESS_CONTACT_EMAIL}`} className="font-semibold text-brand hover:underline">
                {PRESS_CONTACT_EMAIL}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Website</dt>
            <dd className="mt-1 text-ink">www.artispreneur.com</dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={PRESS_LOGO_PATH}
            download
            className="inline-flex rounded-full border border-line bg-elevated px-5 py-2.5 text-sm font-semibold text-ink shadow-sm transition hover:border-brand hover:bg-muted hover:text-brand"
          >
            Download the logo (PNG)
          </a>
          <a
            href={MCP_DEMO_VIDEO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex rounded-full border border-line bg-elevated px-5 py-2.5 text-sm font-semibold text-ink shadow-sm transition hover:border-brand hover:bg-muted hover:text-brand"
          >
            Watch the demo video
          </a>
          <Link
            href="/developers"
            className="inline-flex rounded-full border border-line bg-elevated px-5 py-2.5 text-sm font-semibold text-ink shadow-sm transition hover:border-brand hover:bg-muted hover:text-brand"
          >
            MCP server and integrations
          </Link>
        </div>
      </section>
    </div>
    </div>
  );
}
