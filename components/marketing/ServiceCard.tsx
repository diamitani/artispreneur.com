import type { Service } from "@/lib/content";
import { ServicePurchaseActions } from "@/components/marketing/ServicePurchaseActions";

interface ServiceCardProps {
  service: Service;
  compact?: boolean;
}

/**
 * Service card. The action row is entitlement-aware: signed-in users see
 * "Run it" (owned or subscribed), "Run free preview (N left)" (previews
 * left), or "Buy $X"; anonymous visitors see "Buy $X" plus a sign-in
 * nudge for their free preview.
 */
export async function ServiceCard({ service, compact = false }: ServiceCardProps) {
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
      <ServicePurchaseActions serviceSlug={service.slug} variant="card" />
    </article>
  );
}
