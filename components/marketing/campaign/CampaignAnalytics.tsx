"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { trackFunnel } from "@/lib/analytics/funnel";

function utmProps(sp: URLSearchParams): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
    const v = sp.get(k);
    if (v) out[k] = v.slice(0, 120);
  }
  return out;
}

/** Fires landing_view once per campaign-page view with UTM attribution. */
export function CampaignView({ page }: { page: string }) {
  const sp = useSearchParams();
  useEffect(() => {
    trackFunnel("landing_view", { page, ...utmProps(sp) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);
  return null;
}

/** A CTA link that records cta_click (with UTM attribution) before navigating. */
export function CampaignCta({
  page,
  cta,
  href,
  className,
  children,
}: {
  page: string;
  cta: string;
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  const sp = useSearchParams();
  return (
    <Link
      href={href}
      className={className}
      onClick={() => trackFunnel("cta_click", { page, cta, ...utmProps(sp) })}
    >
      {children}
    </Link>
  );
}
