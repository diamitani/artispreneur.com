/**
 * Stripe Connect Integration Library for Artispreneur
 *
 * This module manages Stripe Connect V2 accounts, V2 account onboarding links,
 * product management on connected accounts, direct charges with application fees,
 * platform subscriptions charged to connected accounts (using customer_account),
 * customer billing portal sessions, and both V2 thin event & standard webhook verification.
 *
 * Stripe API Version: 2026-09-30.endive (used automatically by latest Stripe SDK).
 */
import "server-only";
import Stripe from "stripe";

// ============================================================================
// CONFIGURATION & CLIENT INSTANTIATION
// ============================================================================

/**
 * Placeholder environment variable references:
 * - STRIPE_SECRET_KEY: Your Stripe secret API key (e.g. sk_test_... or sk_live_...)
 * - STRIPE_CONNECT_WEBHOOK_SECRET: Secret for standard subscription webhooks (whsec_...)
 * - STRIPE_THIN_WEBHOOK_SECRET: Secret for V2 Thin Event webhooks (whsec_...)
 * - STRIPE_SUBSCRIPTION_PRICE_ID: Platform subscription Price ID (e.g. price_123...)
 */
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
export const STRIPE_CONNECT_WEBHOOK_SECRET = process.env.STRIPE_CONNECT_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
export const STRIPE_THIN_WEBHOOK_SECRET = process.env.STRIPE_THIN_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
export const STRIPE_SUBSCRIPTION_PRICE_ID = process.env.STRIPE_SUBSCRIPTION_PRICE_ID || "price_sample_artispreneur_creator_monthly";

let cachedStripeClient: Stripe | null = null;
let warnedMissingKey = false;

/**
 * Retrieves or initializes the shared Stripe Client instance.
 * Throws a descriptive error or returns null depending on strictness.
 *
 * @param {boolean} [strict=false] - If true, throws an Error when STRIPE_SECRET_KEY is missing.
 * @returns {Stripe | null} The initialized Stripe client or null.
 */
export function getStripeClient(strict: boolean = false): Stripe | null {
  if (!STRIPE_SECRET_KEY) {
    if (!warnedMissingKey) {
      warnedMissingKey = true;
      console.warn(
        "[stripe-connect] STRIPE_SECRET_KEY is missing. Please set STRIPE_SECRET_KEY in your .env.local file. " +
        "Connect features (onboarding, products, checkouts) are unavailable until it is set.",
      );
    }
    if (strict) {
      throw new Error(
        "Missing STRIPE_SECRET_KEY: Please add STRIPE_SECRET_KEY=sk_test_... to your environment variables.",
      );
    }
    return null;
  }

  if (!cachedStripeClient) {
    // Instantiate Stripe Client using the standard SDK pattern.
    // The Stripe API version defaults to the latest supported by the installed SDK (2026-09-30.endive).
    cachedStripeClient = new Stripe(STRIPE_SECRET_KEY);
  }

  return cachedStripeClient;
}

// ============================================================================
// 1. CREATING CONNECTED ACCOUNTS (V2 API)
// ============================================================================

export interface CreateConnectedAccountParams {
  displayName: string;
  contactEmail: string;
  country?: string;
}

/**
 * Creates a new Stripe Connected Account using the Stripe V2 API.
 *
 * Requirements:
 * - Uses stripeClient.v2.core.accounts.create
 * - Never pass `type` at the top level (do NOT use 'express', 'standard', or 'custom').
 * - Defines full dashboard, stripe-collected fees/losses, and merchant card payment capabilities.
 *
 * @param {CreateConnectedAccountParams} params
 * @returns {Promise<Stripe.V2.Core.Account>} The created V2 Account object
 */
export async function createConnectedAccount(params: CreateConnectedAccountParams): Promise<any> {
  const stripeClient = getStripeClient(true);
  if (!stripeClient) throw new Error("Stripe client could not be initialized");

  const { displayName, contactEmail, country = "us" } = params;

  // Create V2 Connected Account with standard merchant & customer configuration
  const account = await stripeClient.v2.core.accounts.create({
    display_name: displayName,
    contact_email: contactEmail,
    identity: {
      country: country,
    },
    dashboard: "full",
    defaults: {
      responsibilities: {
        fees_collector: "stripe",
        losses_collector: "stripe",
      },
    },
    configuration: {
      customer: {},
      merchant: {
        capabilities: {
          card_payments: {
            requested: true,
          },
        },
      },
    },
  });

  return account;
}

// ============================================================================
// 2. ONBOARDING CONNECTED ACCOUNTS (V2 ACCOUNT LINKS)
// ============================================================================

export interface CreateAccountLinkParams {
  accountId: string;
  refreshUrl: string;
  returnUrl: string;
}

/**
 * Generates an Account Onboarding Link for a V2 Connected Account.
 * Allows the creator/artist to complete identity verification and bank setup on Stripe.
 *
 * @param {CreateAccountLinkParams} params
 * @returns {Promise<Stripe.V2.Core.AccountLink>}
 */
export async function createAccountOnboardingLink(params: CreateAccountLinkParams): Promise<any> {
  const stripeClient = getStripeClient(true);
  if (!stripeClient) throw new Error("Stripe client could not be initialized");

  const { accountId, refreshUrl, returnUrl } = params;

  // Use V2 account links API with merchant and customer onboarding configurations
  const accountLink = await stripeClient.v2.core.accountLinks.create({
    account: accountId,
    use_case: {
      type: "account_onboarding",
      account_onboarding: {
        configurations: ["merchant", "customer"],
        refresh_url: refreshUrl,
        return_url: returnUrl,
      },
    },
  });

  return accountLink;
}

export interface ConnectedAccountStatus {
  accountId: string;
  displayName: string | null;
  contactEmail: string | null;
  readyToProcessPayments: boolean;
  onboardingComplete: boolean;
  requirementsStatus: string | null;
  cardPaymentsStatus: string | null;
  rawAccount: any;
}

/**
 * Directly retrieves the live status of a V2 Connected Account from Stripe.
 * Per specification, this directly queries the Stripe Accounts API rather than relying on stored DB state.
 *
 * @param {string} stripeAccountId - The Stripe account ID (e.g. acct_123)
 * @returns {Promise<ConnectedAccountStatus>}
 */
export async function getConnectedAccountStatus(stripeAccountId: string): Promise<ConnectedAccountStatus> {
  const stripeClient = getStripeClient(true);
  if (!stripeClient) throw new Error("Stripe client could not be initialized");

  // Retrieve account with merchant configuration and requirements included
  const account = await stripeClient.v2.core.accounts.retrieve(stripeAccountId, {
    include: ["configuration.merchant", "requirements"],
  });

  // Extract payment readiness and onboarding deadline status
  const cardPaymentsStatus = account?.configuration?.merchant?.capabilities?.card_payments?.status ?? null;
  const readyToProcessPayments = cardPaymentsStatus === "active";

  const requirementsStatus = account.requirements?.summary?.minimum_deadline?.status ?? null;
  const onboardingComplete =
    requirementsStatus !== "currently_due" && requirementsStatus !== "past_due";

  return {
    accountId: account.id,
    displayName: account.display_name ?? null,
    contactEmail: account.contact_email ?? null,
    readyToProcessPayments,
    onboardingComplete,
    requirementsStatus,
    cardPaymentsStatus,
    rawAccount: account,
  };
}

// ============================================================================
// 3. V2 THIN EVENTS WEBHOOK PARSING & EVENT RETRIEVAL
// ============================================================================

export interface ThinEventPayload {
  id: string;
  object: string;
  type: string;
  created: string;
  livemode: boolean;
  context?: string;
  related_object?: {
    id: string;
    type: string;
    url?: string;
  };
}

/**
 * Parses and verifies a Stripe V2 Thin Event signature, then retrieves the full event data.
 *
 * Thin events contain only minimal metadata ({ id, type, created, object }).
 * To access the event payload and updated requirement fields, the backend fetches
 * the full event from `stripeClient.v2.core.events.retrieve(thinEvent.id)`.
 *
 * @param {string} rawBody - Raw HTTP request body as string
 * @param {string} sigHeader - The `stripe-signature` header value
 * @param {string} webhookSecret - The webhook signing secret
 * @returns {Promise<{ thinEvent: ThinEventPayload; fullEvent: any }>}
 */
export async function parseAndRetrieveThinEvent(
  rawBody: string,
  sigHeader: string,
  webhookSecret: string,
): Promise<{ thinEvent: ThinEventPayload; fullEvent: any }> {
  const stripeClient = getStripeClient(true);
  if (!stripeClient) throw new Error("Stripe client could not be initialized");

  // Verify the signature on the raw body
  if (Stripe.webhooks.signature) {
    Stripe.webhooks.signature.verifyHeader(rawBody, sigHeader, webhookSecret);
  } else {
    stripeClient.webhooks.constructEvent(rawBody, sigHeader, webhookSecret);
  }

  // Parse the thin event payload
  const thinEvent = JSON.parse(rawBody) as ThinEventPayload;

  if (!thinEvent || !thinEvent.id) {
    throw new Error("Invalid thin event format: missing event id");
  }

  // Retrieve the full event data from the V2 Core Events API
  const fullEvent = await stripeClient.v2.core.events.retrieve(thinEvent.id);

  return { thinEvent, fullEvent };
}

// ============================================================================
// 4. CREATING & LISTING PRODUCTS ON CONNECTED ACCOUNTS
// ============================================================================

export interface CreateConnectedProductParams {
  accountId: string;
  name: string;
  description?: string;
  unitAmountCents: number;
  currency?: string;
  images?: string[];
}

/**
 * Creates a Product and Price directly on the Connected Account using the `stripeAccount` header.
 *
 * @param {CreateConnectedProductParams} params
 * @returns {Promise<Stripe.Product>}
 */
export async function createConnectedProduct(params: CreateConnectedProductParams): Promise<Stripe.Product> {
  const stripeClient = getStripeClient(true);
  if (!stripeClient) throw new Error("Stripe client could not be initialized");

  const { accountId, name, description, unitAmountCents, currency = "usd", images } = params;

  // Pass stripeAccount option to execute the request on behalf of the connected account
  const product = await stripeClient.products.create(
    {
      name: name,
      description: description?.trim() || undefined,
      images: images && images.length > 0 ? images : undefined,
      default_price_data: {
        unit_amount: unitAmountCents,
        currency: currency.toLowerCase(),
      },
    },
    {
      stripeAccount: accountId, // Uses the Stripe-Account HTTP header
    },
  );

  return product;
}

export interface ListConnectedProductsParams {
  accountId: string;
  limit?: number;
}

/**
 * Lists active products belonging to a specific connected account.
 *
 * @param {ListConnectedProductsParams} params
 * @returns {Promise<Stripe.ApiList<Stripe.Product>>}
 */
export async function listConnectedProducts(params: ListConnectedProductsParams): Promise<Stripe.ApiList<Stripe.Product>> {
  const stripeClient = getStripeClient(true);
  if (!stripeClient) throw new Error("Stripe client could not be initialized");

  const { accountId, limit = 20 } = params;

  // Retrieve products for the specific connected account with default_price expanded
  const products = await stripeClient.products.list(
    {
      limit: limit,
      active: true,
      expand: ["data.default_price"],
    },
    {
      stripeAccount: accountId, // Stripe-Account header
    },
  );

  return products;
}

// ============================================================================
// 5. DIRECT CHARGES WITH APPLICATION FEE (HOSTED CHECKOUT)
// ============================================================================

export interface DirectChargeCheckoutParams {
  accountId: string;
  priceId?: string;
  productName?: string;
  unitAmountCents?: number;
  currency?: string;
  quantity?: number;
  applicationFeeAmountCents?: number;
  successUrl: string;
  cancelUrl: string;
  customerEmail?: string;
}

/**
 * Creates a Hosted Checkout Session for a Direct Charge to the connected account.
 * Includes an application fee collected by the Artispreneur platform.
 *
 * @param {DirectChargeCheckoutParams} params
 * @returns {Promise<Stripe.Checkout.Session>}
 */
export async function createDirectChargeCheckoutSession(
  params: DirectChargeCheckoutParams,
): Promise<Stripe.Checkout.Session> {
  const stripeClient = getStripeClient(true);
  if (!stripeClient) throw new Error("Stripe client could not be initialized");

  const {
    accountId,
    priceId,
    productName,
    unitAmountCents,
    currency = "usd",
    quantity = 1,
    applicationFeeAmountCents = 0,
    successUrl,
    cancelUrl,
    customerEmail,
  } = params;

  // Construct line item either by existing price ID or ad-hoc price data
  const lineItem = priceId
    ? { price: priceId, quantity }
    : {
        price_data: {
          currency: currency.toLowerCase(),
          product_data: {
            name: productName || "Artispreneur Creator Item",
          },
          unit_amount: unitAmountCents || 1000,
        },
        quantity,
      };

  // Create Checkout Session directly on the connected account
  const session = await stripeClient.checkout.sessions.create(
    {
      mode: "payment",
      line_items: [lineItem],
      customer_email: customerEmail,
      // Not an Artispreneur product purchase. The billing webhook grants
      // tiers only from user_id + product_slug; this kind tells it to skip.
      metadata: { kind: "connect_direct_charge", stripe_account_id: accountId },
      payment_intent_data: {
        // Platform application fee collected on this transaction
        application_fee_amount: applicationFeeAmountCents > 0 ? applicationFeeAmountCents : undefined,
        metadata: { kind: "connect_direct_charge", stripe_account_id: accountId },
      },
      success_url: successUrl,
      cancel_url: cancelUrl,
    },
    {
      stripeAccount: accountId, // Stripe-Account header directs charge to connected account
    },
  );

  return session;
}

// ============================================================================
// 6. CHARGING SUBSCRIPTIONS TO CONNECTED ACCOUNTS (V2 customer_account)
// ============================================================================

export interface CreatorSubscriptionCheckoutParams {
  accountId: string; // The connected account ID (e.g. acct_123)
  /** Authenticated owner. Required so the webhook can tell this apart from a product checkout. */
  userId: string;
  priceId?: string;
  successUrl: string;
  cancelUrl: string;
}

/**
 * Creates a Subscription Checkout Session charged to the Connected Account.
 *
 * In Stripe Connect V2, a single account ID serves as both the connected account
 * and the platform's customer via the `customer_account` property.
 *
 * @param {CreatorSubscriptionCheckoutParams} params
 * @returns {Promise<Stripe.Checkout.Session>}
 */
export async function createCreatorSubscriptionCheckoutSession(
  params: CreatorSubscriptionCheckoutParams,
): Promise<Stripe.Checkout.Session> {
  const stripeClient = getStripeClient(true);
  if (!stripeClient) throw new Error("Stripe client could not be initialized");

  const { accountId, userId, priceId = STRIPE_SUBSCRIPTION_PRICE_ID, successUrl, cancelUrl } = params;
  // Platform charge to the connected account, not an All-Access/Pro/Label
  // product. user_id is the owner; kind keeps the billing webhook from
  // treating a missing product_slug as a broken product checkout.
  const metadata = { kind: "connect_platform_subscription", user_id: userId };

  // Create hosted subscription checkout session at the platform level
  // using customer_account to charge the connected account
  const session = await stripeClient.checkout.sessions.create({
    // With V2 accounts, we pass the connected account ID (acct_...) directly into customer_account
    customer_account: accountId,
    mode: "subscription",
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    metadata,
    subscription_data: { metadata },
    success_url: successUrl,
    cancel_url: cancelUrl,
  });

  return session;
}

// ============================================================================
// 7. CUSTOMER BILLING PORTAL FOR CONNECTED ACCOUNT
// ============================================================================

export interface ConnectedBillingPortalParams {
  accountId: string; // The connected account ID (e.g. acct_123)
  returnUrl: string;
}

/**
 * Creates a Stripe Customer Billing Portal session for the Connected Account.
 * Allows the creator to manage payment methods, view invoices, or change subscription tier.
 *
 * @param {ConnectedBillingPortalParams} params
 * @returns {Promise<Stripe.BillingPortal.Session>}
 */
export async function createConnectedBillingPortalSession(
  params: ConnectedBillingPortalParams,
): Promise<Stripe.BillingPortal.Session> {
  const stripeClient = getStripeClient(true);
  if (!stripeClient) throw new Error("Stripe client could not be initialized");

  const { accountId, returnUrl } = params;

  // Open billing portal using customer_account
  const session = await stripeClient.billingPortal.sessions.create({
    customer_account: accountId,
    return_url: returnUrl,
  });

  return session;
}
