import Link from "next/link";
import { createServerAuthClient } from "@/lib/supabase/server";
import { hasPurchase, isProUser, getPreviewsLeft } from "@/lib/entitlements";
import {
  LABEL_PASS_SLUG,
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
 * Decision logic mirrors authorizeServiceRun (purchase incl. Label Pass →
 * run; pro → run; previews left → free-preview CTA; else buy), but uses the
 * NON-CONSUMING reads (hasPurchase / isProUser / getPreviewsLeft) because
 * calling authorizeServiceRun here would burn a free preview on every page
 * view — consumption must happen at actual run time, not render time.
 *
 * Signed in + entitled → "Run it" (/app affordance).
 * Signed in + previews left → "Run free preview (N left)".
 * Signed in + nothing → "Buy $X" (Stripe Checkout).
 * Anonymous → "Buy $X" + "Sign in for a free preview".
 * Services with no purchasable product mapped keep the legacy "Use now".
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

  const supabase = createServerAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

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
    const [ownPurchase, passPurchase, pro] = await Promise.all([
      hasPurchase(supabase, user.id, product.slug),
      hasPurchase(supabase, user.id, LABEL_PASS_SLUG),
      isProUser(supabase, user.id),
    ]);

    if (ownPurchase || passPurchase || pro) {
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
