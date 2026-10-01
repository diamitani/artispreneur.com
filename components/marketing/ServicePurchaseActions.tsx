import Link from "next/link";
import { createServerAuthClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { hasPurchase, hasTierAtLeast, getPreviewsLeft } from "@/lib/entitlements";
import {
  resolveProductSlug,
  getProduct,
} from "@/lib/products";
import { CheckoutButton } from "@/components/billing/CheckoutButton";
import { formatPrice } from "@/components/billing/format";

interface ServicePurchaseActionsProps {
  serviceSlug: string;
  /** "card" keeps the Preview link; "detail" is the big service-page CTA row. */
  variant: "card" | "detail";
}

const STYLES = {
  card: {
    primary:
      "rounded-ap bg-ink px-3 py-1.5 text-sm font-medium text-bg transition-colors hover:bg-brand",
    secondary:
      "rounded-ap border border-line px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:border-brand hover:text-brand",
    signin:
      "rounded-ap border border-brand px-3 py-1.5 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white",
    wrapper: "mt-5 flex flex-wrap gap-2 border-t border-line pt-4",
  },
  detail: {
    primary:
      "rounded-ap bg-ink px-6 py-3 font-semibold text-bg transition-colors hover:bg-brand",
    secondary:
      "rounded-ap border border-line px-6 py-3 font-semibold text-ink transition-colors hover:border-brand hover:text-brand",
    signin:
      "rounded-ap border border-brand px-6 py-3 font-semibold text-brand transition-colors hover:bg-brand hover:text-white",
    wrapper: "mt-8 flex flex-wrap gap-3",
  },
} as const;

/**
 * Entitlement-aware call-to-action row for a service.
 *
 * 2026-10-01: all 33 marketplace skills are free for signed-in members.
 * Free product → signed in: "Run it"; anonymous: "Sign in to run it free".
 * Paid products (subscriptions) keep the purchase/subscription/preview
 * decision logic below, using NON-CONSUMING reads (hasPurchase /
 * hasTierAtLeast / getPreviewsLeft) because calling authorizeServiceRun
 * here would burn a free preview on every page view — consumption must
 * happen at actual run time, not render time.
 */
export async function ServicePurchaseActions({
  serviceSlug,
  variant,
}: ServicePurchaseActionsProps) {
  const s = STYLES[variant];

  const productSlug = resolveProductSlug(serviceSlug);
  const product = productSlug ? getProduct(productSlug) : undefined;

  if (!product) {
    return (
      <div className={s.wrapper}>
        {variant === "card" && (
          <Link href={`/services/${serviceSlug}`} className={s.secondary}>
            Preview
          </Link>
        )}
        <Link href="/app" className={s.primary}>
          Use now
        </Link>
        <Link href="/app" className={s.secondary}>
          Save to workspace
        </Link>
      </div>
    );
  }

  const priceLabel = formatPrice(product.amountCents, product.currency);
  const isFreeSkill =
    product.billingModel === "one-time" && product.amountCents === 0;

  // Degraded mode: without Supabase configured there is no session and no
  // entitlement data — render the anonymous CTAs instead of throwing during
  // SSR (this 500'd /services and every /services/[slug] in production).
  if (!isSupabaseConfigured()) {
    return (
      <div className={s.wrapper}>
        {variant === "card" && (
          <Link href={`/services/${serviceSlug}`} className={s.secondary}>
            Preview
          </Link>
        )}
        {isFreeSkill ? (
          <Link href="/login" className={s.signin}>
            Sign in to run it free
          </Link>
        ) : (
          <>
            <CheckoutButton
              slug={product.slug}
              label={`Buy ${priceLabel}`}
              className={s.primary}
            />
            <Link href="/login" className={s.signin}>
              Sign in for a free preview
            </Link>
          </>
        )}
      </div>
    );
  }

  const supabase = createServerAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Free skills: signed in → run it; anonymous → sign in.
  if (isFreeSkill) {
    return (
      <div className={s.wrapper}>
        {variant === "card" && (
          <Link href={`/services/${serviceSlug}`} className={s.secondary}>
            Preview
          </Link>
        )}
        {user ? (
          <Link href="/app" className={s.primary}>
            Run it
          </Link>
        ) : (
          <Link href="/login" className={s.signin}>
            Sign in to run it free
          </Link>
        )}
        <Link href="/app" className={s.secondary}>
          Save to workspace
        </Link>
      </div>
    );
  }

  // Primary CTA depends on entitlement; secondary depends on sign-in state.
  // All reads here are non-consuming: fail closed (errors → not entitled).
  let primary: React.ReactNode;
  if (!user) {
    primary = (
      <CheckoutButton
        slug={product.slug}
        label={`Buy ${priceLabel}`}
        className={s.primary}
      />
    );
  } else {
    const [ownPurchase, subscribed] = await Promise.all([
      hasPurchase(supabase, user.id, product.slug),
      hasTierAtLeast(supabase, user.id, "all_access"),
    ]);

    if (ownPurchase || subscribed) {
      primary = (
        <Link href="/app" className={s.primary}>
          Run it
        </Link>
      );
    } else {
      const previewsLeft = await getPreviewsLeft(supabase, user.id, product.slug);
      primary =
        previewsLeft > 0 ? (
          <Link href="/app" className={s.primary}>
            Run free preview ({previewsLeft} left)
          </Link>
        ) : (
          <CheckoutButton
            slug={product.slug}
            label={`Buy ${priceLabel}`}
            className={s.primary}
          />
        );
    }
  }

  const secondary = !user ? (
    <Link href="/login" className={s.signin}>
      Sign in for a free preview
    </Link>
  ) : (
    <Link href="/app" className={s.secondary}>
      Save to workspace
    </Link>
  );

  return (
    <div className={s.wrapper}>
      {variant === "card" && (
        <Link href={`/services/${serviceSlug}`} className={s.secondary}>
          Preview
        </Link>
      )}
      {primary}
      {secondary}
    </div>
  );
}
