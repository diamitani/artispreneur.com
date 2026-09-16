import Link from "next/link";
import type { Service } from "@/lib/content";

interface ServiceCardProps {
  service: Service;
  compact?: boolean;
}

/**
 * Every service card carries the same three actions:
 * Preview (see it, no account) · Use now (run it) · Save to workspace (sign up)
 */
export function ServiceCard({ service, compact = false }: ServiceCardProps) {
  return (
    <article className="flex h-full flex-col rounded-ap border border-line bg-card p-6 shadow-ap">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">
        {service.department}
      </p>
      <h3 className="mt-2 font-display text-xl font-bold text-ink">
        {service.name}
      </h3>
      <p className="mt-1 text-sm font-medium text-ink-soft">{service.tagline}</p>
      {!compact && (
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">{service.blurb}</p>
      )}
      <p className="mt-3 text-sm">
        <span className="rounded-full bg-gold-soft px-3 py-1 font-semibold text-ink">
          {service.pricingLabel}
        </span>
      </p>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
        <Link
          href={`/services/${service.slug}`}
          className="rounded-ap border border-line px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:border-brand hover:text-brand"
        >
          Preview
        </Link>
        <Link
          href="/app"
          className="rounded-ap bg-ink px-3 py-1.5 text-sm font-medium text-bg transition-colors hover:bg-brand"
        >
          Use now
        </Link>
        <Link
          href="/app"
          className="rounded-ap border border-brand px-3 py-1.5 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
        >
          Save to workspace
        </Link>
      </div>
    </article>
  );
}
