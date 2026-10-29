import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  breadcrumbJsonLd,
  founderJsonLd,
  organizationJsonLd,
} from "@/lib/seo/site";

/** Canonical entity schema (Organization + founder Person) for WS8 templates. */
export function EntitySchema() {
  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={founderJsonLd()} />
    </>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: { name: string; path: string }[];
}) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(items)} />
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-faint">
        <ol className="flex flex-wrap items-center gap-2">
          {items.map((item, i) => (
            <li key={item.path} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden="true">/</span>}
              {i === items.length - 1 ? (
                <span aria-current="page" className="font-medium text-ink">
                  {item.name}
                </span>
              ) : (
                <Link href={item.path} className="hover:text-brand hover:underline">
                  {item.name}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}

/**
 * Answer-first block (AEO layer): a 40 to 60 word direct answer that opens
 * every WS8 content template, before the depth. Humans read it too; nothing
 * here is written only for bots.
 */
export function AnswerBlock({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-ap border border-gold bg-gold-soft/40 p-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-ink">
        The short answer
      </p>
      <p className="mt-2 text-lg leading-relaxed text-ink">{children}</p>
    </div>
  );
}

/** One money surface CTA. Every content page links down to exactly one. */
export function MoneyCta({
  eyebrow,
  title,
  body,
  href,
  cta,
}: {
  eyebrow: string;
  title: string;
  body: string;
  href: string;
  cta: string;
}) {
  return (
    <section className="my-10 rounded-ap border border-brand/30 bg-brand/5 p-6 sm:p-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">
        {eyebrow}
      </p>
      <h2 className="mt-2 font-display text-2xl font-bold text-ink">{title}</h2>
      <p className="mt-2 max-w-2xl text-ink-soft">{body}</p>
      <Link
        href={href}
        className="mt-4 inline-flex rounded-full bg-brand px-6 py-3 text-sm font-semibold text-white transition hover:bg-brand-deep"
      >
        {cta}
      </Link>
    </section>
  );
}
