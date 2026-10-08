"use client";

import React, { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

interface ConnectedAccountStatus {
  accountId: string;
  displayName: string | null;
  contactEmail: string | null;
  readyToProcessPayments: boolean;
  onboardingComplete: boolean;
  requirementsStatus: string | null;
  cardPaymentsStatus: string | null;
  warning?: string;
}

interface ProductItem {
  id: string;
  name: string;
  description: string | null;
  default_price?: {
    id: string;
    unit_amount: number;
    currency: string;
  } | null;
  images?: string[];
  active: boolean;
}

function ConnectDashboardPageContent() {
  const searchParams = useSearchParams();
  const initialAccountId = searchParams.get("accountId") || "";
  const onboardedParam = searchParams.get("onboarded");
  const subscribedParam = searchParams.get("subscribed");

  // State
  const [accountId, setAccountId] = useState<string>(initialAccountId);
  const [inputAccountId, setInputAccountId] = useState<string>(initialAccountId);
  const [accountStatus, setAccountStatus] = useState<ConnectedAccountStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  // New Account Creation Form
  const [displayName, setDisplayName] = useState<string>("Artispreneur Records");
  const [contactEmail, setContactEmail] = useState<string>("artist@artispreneur.com");
  const [country, setCountry] = useState<string>("us");
  const [creatingAccount, setCreatingAccount] = useState<boolean>(false);
  const [createAccountMsg, setCreateAccountMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Onboarding Link State
  const [onboardingLoading, setOnboardingLoading] = useState<boolean>(false);

  // Subscription / Portal State
  const [subscribing, setSubscribing] = useState<boolean>(false);
  const [portalLoading, setPortalLoading] = useState<boolean>(false);

  // Products State
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(false);
  const [newProdName, setNewProdName] = useState<string>("Master Stem Pack & EPK");
  const [newProdDesc, setNewProdDesc] = useState<string>("High-resolution master stems, lossless WAV files, and press assets.");
  const [newProdPrice, setNewProdPrice] = useState<number>(49);
  const [creatingProduct, setCreatingProduct] = useState<boolean>(false);
  const [productMsg, setProductMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Fetch account status directly from API
  const fetchStatus = async (targetId: string) => {
    if (!targetId || !targetId.startsWith("acct_")) return;
    setLoadingStatus(true);
    setStatusError(null);
    try {
      const res = await fetch(`/api/connect/accounts/${targetId}/status`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch status");
      setAccountStatus(data);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : "Error fetching status");
    } finally {
      setLoadingStatus(false);
    }
  };

  // Fetch products from connected account
  const fetchProducts = async (targetId: string) => {
    if (!targetId || !targetId.startsWith("acct_")) return;
    setLoadingProducts(true);
    try {
      const res = await fetch(`/api/connect/products?accountId=${targetId}`);
      const data = await res.json();
      if (res.ok && data.products) {
        setProducts(data.products);
      }
    } catch (err) {
      console.error("Failed to fetch products:", err);
    } finally {
      setLoadingProducts(false);
    }
  };

  // Initial load
  useEffect(() => {
    if (accountId) {
      fetchStatus(accountId);
      fetchProducts(accountId);
    }
  }, [accountId]);

  // Create Connected Account
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingAccount(true);
    setCreateAccountMsg(null);
    try {
      const res = await fetch("/api/connect/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, contactEmail, country }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Account creation failed");

      const newId = data.account?.id || data.mockAccountId;
      setAccountId(newId);
      setInputAccountId(newId);
      setCreateAccountMsg({
        type: "success",
        text: `Created Connect Account: ${newId}. You can now start onboarding!`,
      });
      fetchStatus(newId);
      fetchProducts(newId);
    } catch (err) {
      setCreateAccountMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to create account",
      });
    } finally {
      setCreatingAccount(false);
    }
  };

  // Start Onboarding
  const handleStartOnboarding = async () => {
    if (!accountId) return;
    setOnboardingLoading(true);
    try {
      const res = await fetch(`/api/connect/accounts/${accountId}/onboard`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create onboarding link");
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Onboarding error");
    } finally {
      setOnboardingLoading(false);
    }
  };

  // Subscribe Connected Account
  const handleSubscribe = async () => {
    if (!accountId) return;
    setSubscribing(true);
    try {
      const res = await fetch(`/api/connect/accounts/${accountId}/subscribe`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to start subscription checkout");
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Subscription error");
    } finally {
      setSubscribing(false);
    }
  };

  // Open Billing Portal
  const handleOpenPortal = async () => {
    if (!accountId) return;
    setPortalLoading(true);
    try {
      const res = await fetch(`/api/connect/accounts/${accountId}/portal`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.hint || "Failed to open billing portal");
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Portal error");
    } finally {
      setPortalLoading(false);
    }
  };

  // Create Product
  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId) return;
    setCreatingProduct(true);
    setProductMsg(null);
    try {
      const res = await fetch("/api/connect/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId,
          name: newProdName,
          description: newProdDesc,
          unitAmountCents: Math.round(newProdPrice * 100),
          currency: "usd",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create product");

      setProductMsg({ type: "success", text: `Product "${newProdName}" created successfully on account ${accountId}!` });
      setNewProdName("");
      setNewProdDesc("");
      fetchProducts(accountId);
    } catch (err) {
      setProductMsg({ type: "error", text: err instanceof Error ? err.message : "Error creating product" });
    } finally {
      setCreatingProduct(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-10">
        
        {/* Header */}
        <div className="border-b border-slate-800 pb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 text-xs font-semibold tracking-wider uppercase mb-3 border border-amber-500/20">
              Stripe Connect V2 Architecture
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
              Artispreneur Creator Connect Hub
            </h1>
            <p className="text-slate-400 mt-2 text-sm md:text-base max-w-2xl">
              Onboard artists to Stripe Connect V2, create merchandise & catalogue products,
              charge platform subscriptions using <code className="text-amber-300 font-mono">customer_account</code>, and process direct charges with application fees.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/connect/services/new"
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition shadow-lg shadow-amber-500/20"
            >
              + List Music Service & Rates
            </Link>
            <Link
              href="/marketplace"
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition shadow-lg shadow-indigo-950/50"
            >
              Grand Marketplace ↗
            </Link>
            {accountId && (
              <Link
                href={`/connect/storefront/${accountId}`}
                target="_blank"
                className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm transition shadow-lg shadow-emerald-950/50"
              >
                View Storefront →
              </Link>
            )}
          </div>
        </div>

        {/* Notifications */}
        {onboardedParam && (
          <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-sm flex items-center justify-between">
            <span>🎉 Account onboarding session completed! Live status refreshed below.</span>
            <button onClick={() => fetchStatus(accountId)} className="underline hover:text-white font-semibold">
              Refresh Status
            </button>
          </div>
        )}
        {subscribedParam && (
          <div className="p-4 rounded-xl bg-blue-950/60 border border-blue-500/30 text-blue-300 text-sm flex items-center justify-between">
            <span>✨ Platform subscription activated for account <span className="font-mono">{accountId}</span>!</span>
          </div>
        )}

        {/* Account Selector / Switcher */}
        <div className="p-6 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            Active Connected Account
          </h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="acct_123..."
              value={inputAccountId}
              onChange={(e) => setInputAccountId(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <button
              onClick={() => {
                const target = inputAccountId.trim();
                setAccountId(target);
                if (target) {
                  fetchStatus(target);
                  fetchProducts(target);
                }
              }}
              className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium transition"
            >
              Load Account
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Section 1: Create Connected Account */}
          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-white">1. Create Connected Account (V2)</h2>
                <span className="text-xs font-mono bg-slate-800 text-slate-300 px-2.5 py-1 rounded-md">
                  v2.core.accounts.create
                </span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed mb-6">
                Creates a new Connect Account with V2 schema (defines merchant card payments capabilities and full dashboard). Never passes top-level type.
              </p>

              <form onSubmit={handleCreateAccount} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wide">
                    Artist / Brand Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wide">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wide">
                    Country
                  </label>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="us">United States (US)</option>
                    <option value="ca">Canada (CA)</option>
                    <option value="gb">United Kingdom (GB)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={creatingAccount}
                  className="w-full mt-2 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50"
                >
                  {creatingAccount ? "Creating Account..." : "Create V2 Connected Account"}
                </button>
              </form>

              {createAccountMsg && (
                <div
                  className={`mt-4 p-3 rounded-lg text-xs ${
                    createAccountMsg.type === "success"
                      ? "bg-emerald-950/70 text-emerald-300 border border-emerald-800"
                      : "bg-rose-950/70 text-rose-300 border border-rose-800"
                  }`}
                >
                  {createAccountMsg.text}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-500">
              💡 Stored in Supabase <code className="text-slate-400">connect_accounts</code> mapping table.
            </div>
          </div>

          {/* Section 2: Account Status & Onboarding */}
          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-white">2. Onboard & Live Status</h2>
                <button
                  onClick={() => fetchStatus(accountId)}
                  disabled={!accountId || loadingStatus}
                  className="text-xs text-amber-400 hover:text-amber-300 font-medium underline"
                >
                  {loadingStatus ? "Refreshing..." : "Query Stripe API"}
                </button>
              </div>

              {!accountId ? (
                <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl text-slate-500 text-sm">
                  Create or select a connected account to view live onboarding status.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Account ID:</span>
                      <span className="font-mono text-white font-medium">{accountId}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Card Payments Capability:</span>
                      <span
                        className={`font-semibold px-2 py-0.5 rounded ${
                          accountStatus?.readyToProcessPayments
                            ? "bg-emerald-500/20 text-emerald-400"
                            : "bg-amber-500/20 text-amber-400"
                        }`}
                      >
                        {accountStatus?.cardPaymentsStatus || "inactive"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Onboarding Status:</span>
                      <span
                        className={`font-semibold px-2 py-0.5 rounded ${
                          accountStatus?.onboardingComplete
                            ? "bg-emerald-500/20 text-emerald-400"
                            : "bg-rose-500/20 text-rose-400"
                        }`}
                      >
                        {accountStatus?.onboardingComplete ? "Complete" : "Action Required"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Requirements Deadline:</span>
                      <span className="text-slate-300 font-mono">
                        {accountStatus?.requirementsStatus || "none"}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={handleStartOnboarding}
                    disabled={onboardingLoading}
                    className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-indigo-950/50 disabled:opacity-50"
                  >
                    {onboardingLoading ? "Generating Link..." : "Onboard to Collect Payments (V2 Account Link) →"}
                  </button>
                </div>
              )}
            </div>

            {/* Section 3: Platform Subscriptions for Connected Accounts */}
            <div className="pt-6 border-t border-slate-800 space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center justify-between">
                <span>Platform Subscription</span>
                <span className="text-[11px] font-mono text-slate-400">customer_account: {accountId || "acct_..."}</span>
              </h3>
              <p className="text-xs text-slate-400">
                Charge the Artispreneur Creator Pro subscription directly to the connected account.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  onClick={handleSubscribe}
                  disabled={!accountId || subscribing}
                  className="py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold transition disabled:opacity-40"
                >
                  {subscribing ? "Opening Checkout..." : "Subscribe Account"}
                </button>
                <button
                  onClick={handleOpenPortal}
                  disabled={!accountId || portalLoading}
                  className="py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition disabled:opacity-40"
                >
                  {portalLoading ? "Opening..." : "Customer Portal"}
                </button>
              </div>
            </div>
          </div>

        </div>

        {/* Section 4: Product Creation & Storefront Catalog */}
        <div className="p-6 md:p-8 rounded-2xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-8">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-2xl font-bold text-white">3. Products on Connected Account</h2>
              <p className="text-slate-400 text-xs mt-1">
                Created with <code className="text-amber-300 font-mono">stripeAccount: {accountId || "acct_..."}</code> header.
              </p>
            </div>
            {accountId && (
              <Link
                href={`/connect/storefront/${accountId}`}
                target="_blank"
                className="text-xs font-semibold text-amber-400 hover:text-amber-300 underline"
              >
                Open Storefront ({products.length} Products) ↗
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Create Product Form */}
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider text-slate-300">
                Add New Product / Stem
              </h3>
              <form onSubmit={handleCreateProduct} className="space-y-3.5">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Product Title</label>
                  <input
                    type="text"
                    required
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    placeholder="e.g. Master Beats Vol. 1"
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={newProdDesc}
                    onChange={(e) => setNewProdDesc(e.target.value)}
                    placeholder="WAV files + stems..."
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Price (USD $)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    required
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!accountId || creatingProduct}
                  className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition disabled:opacity-50"
                >
                  {creatingProduct ? "Creating on Stripe..." : "Create Product on Account"}
                </button>
              </form>

              {productMsg && (
                <div
                  className={`p-3 rounded-lg text-xs ${
                    productMsg.type === "success"
                      ? "bg-emerald-950/70 text-emerald-300 border border-emerald-800"
                      : "bg-rose-950/70 text-rose-300 border border-rose-800"
                  }`}
                >
                  {productMsg.text}
                </div>
              )}
            </div>

            {/* Existing Products List */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider">
                  Active Products on Connected Account
                </h3>
                <button
                  onClick={() => fetchProducts(accountId)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Refresh
                </button>
              </div>

              {!accountId ? (
                <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl text-slate-500 text-xs">
                  Select an account to load products.
                </div>
              ) : loadingProducts ? (
                <div className="p-8 text-center text-slate-400 text-xs">Loading products...</div>
              ) : products.length === 0 ? (
                <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl text-slate-500 text-xs">
                  No products found on this connected account yet. Create your first product above.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {products.map((prod) => (
                    <div
                      key={prod.id}
                      className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-semibold text-white text-sm">{prod.name}</h4>
                          <span className="text-xs font-bold text-amber-400">
                            {prod.default_price
                              ? `$${(prod.default_price.unit_amount / 100).toFixed(2)}`
                              : "Price N/A"}
                          </span>
                        </div>
                        {prod.description && (
                          <p className="text-xs text-slate-400 mt-1 line-clamp-2">{prod.description}</p>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 flex justify-between items-center pt-2 border-t border-slate-900">
                        <span>{prod.id}</span>
                        <span className="text-emerald-400 font-sans font-semibold">Active</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Section 5: Webhooks & CLI Developer Guide */}
        <div className="p-6 md:p-8 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span>⚡</span> Webhook Testing & Stripe CLI Commands
          </h2>
          <p className="text-slate-400 text-xs max-w-3xl">
            Stripe Connect V2 introduces <strong>Thin Events</strong> for account requirement changes and standard events for subscriptions.
            Test locally with the official Stripe CLI:
          </p>

          <div className="space-y-3 pt-2">
            <div>
              <div className="text-xs font-semibold text-amber-400 mb-1">
                1. Listen for V2 Thin Events (Account Requirements & Capability Changes):
              </div>
              <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 font-mono text-xs overflow-x-auto">
                stripe listen --thin-events &apos;v2.core.account[requirements].updated,v2.core.account[.recipient].capability_status_updated,v2.core.account[configuration.merchant].capability_status_updated,v2.core.account[configuration.customer].capability_status_updated&apos; --forward-thin-to http://localhost:3000/api/connect/webhooks/thin
              </pre>
            </div>

            <div>
              <div className="text-xs font-semibold text-blue-400 mb-1">
                2. Listen for Subscription & Billing Portal Webhooks:
              </div>
              <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 font-mono text-xs overflow-x-auto">
                stripe listen --events &apos;customer.subscription.updated,customer.subscription.deleted,payment_method.attached,payment_method.detached,customer.updated,billing_portal.session.created&apos; --forward-to http://localhost:3000/api/connect/webhooks/subscriptions
              </pre>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

/**
 * useSearchParams() needs a Suspense boundary so the page can be prerendered
 * (Next.js missing-suspense-with-csr-bailout).
 */
export default function ConnectDashboardPage() {
  return (
    <Suspense fallback={null}>
      <ConnectDashboardPageContent />
    </Suspense>
  );
}
