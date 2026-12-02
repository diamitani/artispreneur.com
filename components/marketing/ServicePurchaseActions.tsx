import Link from "next/link";
import { createServerAuthClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { hasPurchase, hasTierAtLeast, getPreviewsLeft } from "@/lib/entitlements";
import {
  resolveProductSlug,
  getProduct,
  isFreeSkillProduct,
} from "@/lib/products";
import { CheckoutButton } from "@/components/billing/CheckoutButton";
import { formatPrice } from "@/components/billing/format";
import { getSkill } from "@/lib/skills/catalog";
import { createServiceClient } from "@/lib/supabase/server";
import { listInstallations } from "@/lib/skills/installations-server";
import { InstallToolButton } from "@/components/tools/InstallToolButton";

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
 * Decision logic mirrors authorizeServiceRun (purchase → run; All-Access /
 * Label subscription → run; previews left → free-preview CTA; else buy), but uses the
 * NON-CONSUMING reads (hasPurchase / hasTierAtLeast / getPreviewsLeft) because
 * calling authorizeServiceRun here would burn a free preview on every page
 * view — consumption must happen at actual run time, not render time.
 *
 * Free marketplace skills (amountCents 0): signed in → "Run it";
 * anonymous → "Sign in to run it free". No Buy button, no preview quota.
 * Paid products keep the legacy flow:
 * Signed in + entitled → "Run it" (/app affordance).
 * Signed in + previews left → "Run free preview (N left)".
 * Signed in + nothing → "Buy $X" (Stripe Checkout).
 * Anonymous → "Buy $X" + "Sign in for a free preview".
 * Services with no purchasable product mapped keep the legacy "Use now".
 */

/** Install control for the detail page: signed-in members only, runnable skills only. */
async function installControl(slug: string, userId: string | null, variant: "card" | "detail") {
  if (variant !== "detail" || !userId || !getSkill(slug)) return null;
  // Missing workspace table (or any read failure) renders the not-installed
  // state: a tap then either installs or reports setup pending (503) —
  // honest either way, never a fake "installed".
  let installed = false;
  try {
    const result = await listInstallations(createServiceClient(), userId);
    installed = result.installs.some((i) => i.skill.slug === slug);
  } catch {
    installed = false;
  }
  return <InstallToolButton slug={slug} initialInstalled={installed} variant="detail" />;
}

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
  // Every catalog skill: open the desk that runs it, with the starter queued.
  const runHref = getSkill(product.slug) ? `/app/desks/go?skill=${product.slug}` : "/app";
  const signinHref = `/login?next=${encodeURIComponent(`/services/${serviceSlug}`)}`;
  const freeSkill = isFreeSkillProduct(product);

  // Free skills: no purchase flow at all. Signed-in members run them;
  // everyone else is asked to sign in. This branch intentionally skips the
  // Supabase/preview logic below.
  if (freeSkill) {
    if (!isSupabaseConfigured()) {
      return (
        <div className={s.wrapper}>
          {variant === "card" && (
            <Link href={`/services/${serviceSlug}`} className={s.secondary}>
              Preview
            </Link>
          )}
          <Link href={signinHref} className={s.signin}>
            Sign in to run it free
          </Link>
        </div>
      );
    }
    const supabaseFree = createServerAuthClient();
    const {
      data: { user: freeUser },
    } = await supabaseFree.auth.getUser();
    return (
      <div className={s.wrapper}>
        {variant === "card" && (
          <Link href={`/services/${serviceSlug}`} className={s.secondary}>
            Preview
          </Link>
        )}
        {freeUser ? (
          <Link href={runHref} className={s.primary}>
            Run it
          </Link>
        ) : (
          <Link href={signinHref} className={s.signin}>
            Sign in to run it free
          </Link>
        )}
        {freeUser && getSkill(product.slug) && (
          <a href={`/api/skills/${product.slug}/package`} className={s.secondary}>
            Download plugin
          </a>
        )}
        {freeUser && (await installControl(product.slug, freeUser.id, variant))}
      </div>
    );
  }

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
        <CheckoutButton
          slug={product.slug}
          label={`Buy ${priceLabel}`}
          className={s.primary}
        />
        <Link href={signinHref} className={s.signin}>
          Sign in for a free preview
        </Link>
      </div>
    );
  }

  const supabase = createServerAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Primary CTA depends on entitlement; secondary depends on sign-in state.
  // All reads here are non-consuming: fail closed (errors → not entitled).
  let primary: React.ReactNode;
  let entitled = false;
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
      entitled = true;
      primary = (
        <Link href={runHref} className={s.primary}>
          Run it
        </Link>
      );
      // EPK Builder owners: the first kit is included; updates are $5.99 each.
      if (ownPurchase && product.slug === "create-an-epk") {
        primary = (
          <>
            {primary}
            <CheckoutButton
              slug="epk-update"
              label={`Buy an update — ${formatPrice(599, "usd")}`}
              className={s.secondary}
            />
          </>
        );
      }
    } else {
      const previewsLeft = await getPreviewsLeft(supabase, user.id, product.slug);
      primary =
        previewsLeft > 0 ? (
          <Link href={runHref} className={s.primary}>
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
    <Link href={signinHref} className={s.signin}>
      Sign in for a free preview
    </Link>
  ) : entitled && getSkill(product.slug) ? (
    <a href={`/api/skills/${product.slug}/package`} className={s.secondary}>
      Download plugin
    </a>
  ) : (
    <Link href="/pricing" className={s.secondary}>
      Unlock every tool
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
      {user && entitled && (await installControl(product.slug, user.id, variant))}
    </div>
  );
}
