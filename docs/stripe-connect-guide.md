# Stripe Connect V2 Integration Guide for Artispreneur

This document describes the complete Stripe Connect integration implemented in Artispreneur, utilizing the **Stripe V2 API**, **Account Links**, **Direct Charges with Application Fees**, **Platform Subscriptions with `customer_account`**, and **V2 Thin Events Webhooks**.

---

## 1. Overview & Architecture

Artispreneur provides creators, artists, and music entrepreneurs with a self-serve platform to:
1. **Onboard as Connected Merchants (Stripe Connect V2)** to sell tracks, stem packs, EPKs, and merchandise.
2. **Collect Direct Charges with Platform Application Fees** via hosted Stripe Checkout sessions.
3. **Subscribe to Platform Plans** using their single connected account identifier (`customer_account: "acct_..."`).
4. **Manage Payouts & Invoices** through the Stripe Express/Custom Dashboard and Customer Billing Portal.
5. **Real-time Webhook Synchronization** via V2 Thin Events (`v2.core.account[...]`) and standard subscription events.

```mermaid
sequenceDiagram
    autonumber
    actor Artist as Creator / Artist
    actor Fan as Customer / Fan
    participant App as Artispreneur Web App
    participant API as Connect Backend API
    participant Stripe as Stripe Connect Platform

    %% 1. Onboarding
    Note over Artist,Stripe: 1. Creator Onboarding (V2 API)
    Artist->>App: Clicks "Create V2 Connected Account"
    App->>API: POST /api/connect/accounts
    API->>Stripe: stripeClient.v2.core.accounts.create()
    Stripe-->>API: Returns Account Object (acct_...)
    API-->>App: Account ID Created
    Artist->>App: Clicks "Onboard to Collect Payments"
    App->>API: POST /api/connect/accounts/[id]/onboard
    API->>Stripe: stripeClient.v2.core.accountLinks.create()
    Stripe-->>API: Returns Onboarding URL
    API-->>App: Redirects Creator to Stripe Hosted Onboarding

    %% 2. Webhook Requirements Sync
    Note over Stripe,API: 2. Requirement Changes (V2 Thin Events)
    Stripe->>API: POST /api/connect/webhooks/thin (Thin Event: id, type)
    API->>Stripe: stripeClient.v2.core.events.retrieve(thinEvent.id)
    Stripe-->>API: Full Event Payload (Requirements & Capability Status)

    %% 3. Product Creation & Direct Charge
    Note over Artist,Fan: 3. Products & Direct Charge Storefront
    Artist->>App: Creates Product ("Master Stems", $49)
    App->>API: POST /api/connect/products (stripeAccount: acct_...)
    API->>Stripe: stripeClient.products.create({}, { stripeAccount })
    Fan->>App: Visits Storefront (/connect/storefront/[acct_id])
    App->>API: GET /api/connect/products?accountId=acct_...
    Fan->>App: Clicks "Buy Now"
    App->>API: POST /api/connect/checkout (stripeAccount: acct_...)
    API->>Stripe: stripeClient.checkout.sessions.create({ line_items, payment_intent_data: { application_fee_amount } }, { stripeAccount })
    Stripe-->>Fan: Hosted Checkout Screen -> Direct Charge processed to Artist

    %% 4. Platform Subscription
    Note over Artist,Stripe: 4. Platform Subscription (customer_account)
    Artist->>App: Subscribes to Creator Pro Plan
    App->>API: POST /api/connect/accounts/[id]/subscribe
    API->>Stripe: stripeClient.checkout.sessions.create({ customer_account: acct_..., mode: 'subscription' })
    Stripe-->>Artist: Subscription Checkout Screen
```

---

## 2. Environment Variables Configuration

Copy these variables into your `.env.local`:

```bash
# Stripe Secret API Key (test or live)
STRIPE_SECRET_KEY=sk_test_51...

# Stripe Publishable Key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51...

# Webhook Secret for standard subscription & portal events (whsec_...)
STRIPE_CONNECT_WEBHOOK_SECRET=whsec_...

# Webhook Secret for V2 Thin Events (whsec_...)
STRIPE_THIN_WEBHOOK_SECRET=whsec_...

# Optional: Platform subscription recurring price ID
STRIPE_SUBSCRIPTION_PRICE_ID=price_1...
```

---

## 3. Core Implementation Flows

### 3.1 Initializing the Stripe Client
All requests use `stripeClient` instantiated with the Stripe secret key. The SDK automatically selects the latest API version (`2026-09-30.endive`):

```typescript
import Stripe from "stripe";
export const stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY!);
```

### 3.2 Creating Connected Accounts (V2 API)
Account creation strictly follows the V2 schema. Never pass top-level `type: 'express' | 'standard' | 'custom'`:

```typescript
const account = await stripeClient.v2.core.accounts.create({
  display_name: displayName,
  contact_email: contactEmail,
  identity: {
    country: "us",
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
```

### 3.3 Onboarding via V2 Account Links
```typescript
const accountLink = await stripeClient.v2.core.accountLinks.create({
  account: accountId,
  use_case: {
    type: "account_onboarding",
    account_onboarding: {
      configurations: ["merchant", "customer"],
      refresh_url: `${origin}/connect/dashboard?accountId=${accountId}&refresh=true`,
      return_url: `${origin}/connect/dashboard?accountId=${accountId}&onboarded=true`,
    },
  },
});
```

### 3.4 Live Status Retrieval
Query the accounts API directly without storing onboarding status in a database:

```typescript
const account = await stripeClient.v2.core.accounts.retrieve(stripeAccountId, {
  include: ["configuration.merchant", "requirements"],
});

const readyToProcessPayments =
  account?.configuration?.merchant?.capabilities?.card_payments?.status === "active";

const requirementsStatus =
  account.requirements?.summary?.minimum_deadline?.status;

const onboardingComplete =
  requirementsStatus !== "currently_due" && requirementsStatus !== "past_due";
```

### 3.5 Creating & Listing Products on Connected Accounts
Uses the `stripeAccount` option to pass the `Stripe-Account` HTTP header:

```typescript
// Create Product
const product = await stripeClient.products.create({
  name: "Master Audio Stem Pack",
  description: "Exclusive WAV stems & license",
  default_price_data: {
    unit_amount: 4900,
    currency: "usd",
  },
}, {
  stripeAccount: accountId,
});

// List Products
const products = await stripeClient.products.list({
  limit: 20,
  active: true,
  expand: ["data.default_price"],
}, {
  stripeAccount: accountId,
});
```

### 3.6 Direct Charges with Application Fees
```typescript
const session = await stripeClient.checkout.sessions.create({
  mode: "payment",
  line_items: [{ price_data: { ... }, quantity: 1 }],
  payment_intent_data: {
    application_fee_amount: 490, // 10% platform fee in cents
  },
  success_url: `${origin}/connect/storefront/${accountId}/success?session_id={CHECKOUT_SESSION_ID}`,
  cancel_url: `${origin}/connect/storefront/${accountId}`,
}, {
  stripeAccount: accountId,
});
```

### 3.7 Platform Subscriptions for Connected Accounts (`customer_account`)
With Stripe Connect V2, the connected account ID (`acct_...`) is passed into `customer_account`:

```typescript
// Create Subscription Checkout
const session = await stripeClient.checkout.sessions.create({
  customer_account: accountId, // "acct_..."
  mode: "subscription",
  line_items: [{ price: process.env.STRIPE_SUBSCRIPTION_PRICE_ID, quantity: 1 }],
  success_url: `${origin}/connect/dashboard?accountId=${accountId}&subscribed=true`,
  cancel_url: `${origin}/connect/dashboard?accountId=${accountId}`,
});

// Open Customer Billing Portal
const portalSession = await stripeClient.billingPortal.sessions.create({
  customer_account: accountId,
  return_url: `${origin}/connect/dashboard?accountId=${accountId}`,
});
```

---

## 4. Webhook Setup & Local Testing

### 4.1 V2 Thin Events Webhook
Listen for requirement and capability updates:

```bash
stripe listen --thin-events \
  'v2.core.account[requirements].updated,v2.core.account[.recipient].capability_status_updated,v2.core.account[configuration.merchant].capability_status_updated,v2.core.account[configuration.customer].capability_status_updated' \
  --forward-thin-to http://localhost:3000/api/connect/webhooks/thin
```

### 4.2 Subscription & Portal Webhooks
Listen for subscription lifecycle updates:

```bash
stripe listen --events \
  'customer.subscription.updated,customer.subscription.deleted,payment_method.attached,payment_method.detached,customer.updated,billing_portal.session.created' \
  --forward-to http://localhost:3000/api/connect/webhooks/subscriptions
```

---

## 5. UI Routes Summary

| Route | Purpose |
|---|---|
| `/connect` / `/connect/dashboard` | Creator Hub: Account Creation, Live Onboarding Status, Subscription Checkout & Billing Portal, Product Creation |
| `/connect/storefront/[accountId]` | Public Storefront: Displays active products and runs Direct Charge Hosted Checkouts with Platform Fee |
| `/connect/storefront/[accountId]/success` | Purchase Confirmation Screen |
