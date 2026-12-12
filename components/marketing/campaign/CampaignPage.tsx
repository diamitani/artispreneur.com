import { Suspense, type ReactNode } from "react";
import { SectionIntro } from "@/components/marketing/home/visuals";
import { CampaignView, CampaignCta } from "./CampaignAnalytics";

export type ClaimStatus = "live" | "sample" | "planned";

export interface CampaignClaim {
  text: string;
  status: ClaimStatus;
}

const STATUS_STYLE: Record<ClaimStatus, { label: string; cls: string }> = {
  live: { label: "Live", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200" },
  sample: { label: "Sample", cls: "bg-amber-50 text-amber-800 ring-amber-200" },
  planned: { label: "Planned", cls: "bg-neutral-100 text-neutral-600 ring-neutral-200" },
};

function withUtm(href: string, searchParams?: Record<string, string | string[] | undefined>): string {
  if (!searchParams) return href;
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) {
    if (typeof v === "string" && (k.startsWith("utm_") || k === "c")) q.set(k, v.slice(0, 120));
  }
  const s = q.toString();
  if (!s) return href;
  return href + (href.includes("?") ? "&" : "?") + s;
}

/**
 * Shared landing template for campaign/gap pages. Every factual claim carries
 * an honesty label: Live (verified in the product today), Sample (illustrative
 * example) or Planned (not yet on sale). UTM parameters on the page URL are
 * preserved into CTA hrefs so signup attribution keeps the campaign.
 */
export default function CampaignPage({
  page,
  chip,
  title,
  accent,
  body,
  claims,
  primaryCta,
  secondaryCta,
  footnote,
  searchParams,
  children,
}: {
  page: string;
  chip: string;
  title: string;
  accent?: string;
  body: string;
  claims: CampaignClaim[];
  primaryCta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  footnote?: ReactNode;
  searchParams?: Record<string, string | string[] | undefined>;
  children?: ReactNode;
}) {
  const primaryHref = withUtm(primaryCta.href, searchParams);
  const secondaryHref = secondaryCta ? withUtm(secondaryCta.href, searchParams) : undefined;
  return (
    <main>
      <Suspense fallback={null}>
        <CampaignView page={page} />
      </Suspense>
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8">
          <SectionIntro as="h1" chip={chip} title={title} accent={accent} body={body} />
          <div className="mx-auto mt-10 max-w-2xl">
            <ul className="space-y-3 text-left">
              {claims.map((c, i) => {
                const s = STATUS_STYLE[c.status];
                return (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-xl border border-[color:var(--hv-line)] bg-white px-4 py-3 text-sm text-[color:var(--hv-ink)]"
                  >
                    <span
                      className={`mt-0.5 inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${s.cls}`}
                    >
                      {s.label}
                    </span>
                    <span>{c.text}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Suspense fallback={null}>
                <CampaignCta
                  page={page}
                  cta={primaryCta.label}
                  href={primaryHref}
                  className="inline-flex items-center justify-center rounded-full bg-black px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                >
                  {primaryCta.label}
                </CampaignCta>
                {secondaryCta && secondaryHref ? (
                  <CampaignCta
                    page={page}
                    cta={secondaryCta.label}
                    href={secondaryHref}
                    className="inline-flex items-center justify-center rounded-full border border-[color:var(--hv-line)] px-6 py-3 text-sm font-semibold text-[color:var(--hv-ink)] transition hover:bg-neutral-50"
                  >
                    {secondaryCta.label}
                  </CampaignCta>
                ) : null}
              </Suspense>
            </div>
            {footnote ? (
              <p className="mt-6 text-center text-xs text-[color:var(--hv-ink-soft)]">{footnote}</p>
            ) : null}
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
