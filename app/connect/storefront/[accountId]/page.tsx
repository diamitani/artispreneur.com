"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

/**
 * PRODUCTION NOTE:
 * In a production architecture, you should map a vanity handle, custom domain,
 * or artist username (e.g., /store/pat-mini or https://patmini.artispreneur.com)
 * to the underlying Stripe Connected Account ID in your database, rather than
 * exposing raw Stripe Account IDs (acct_...) directly in customer-facing URLs.
 */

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

export default function ConnectedAccountStorefrontPage() {
  const params = useParams();
  const accountId = (params?.accountId as string) || "";

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [purchasingProdId, setPurchasingProdId] = useState<string | null>(null);

  // Fetch products for this specific connected account
  useEffect(() => {
    async function loadProducts() {
      if (!accountId) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/connect/products?accountId=${accountId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load storefront products");
        setProducts(data.products || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Error loading products");
      } finally {
        setLoading(false);
      }
    }
    loadProducts();
  }, [accountId]);

  // Handle Direct Charge Checkout
  const handleBuyProduct = async (product: ProductItem) => {
    setPurchasingProdId(product.id);
    try {
      const priceId = product.default_price?.id;
      const unitAmountCents = product.default_price?.unit_amount || 1000;
      const currency = product.default_price?.currency || "usd";

      // 10% platform application fee collected by Artispreneur
      const applicationFeeAmountCents = Math.round(unitAmountCents * 0.1);

      const res = await fetch("/api/connect/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId,
          priceId: priceId?.startsWith("price_demo_") ? undefined : priceId,
          productName: product.name,
          unitAmountCents,
          currency,
          quantity: 1,
          applicationFeeAmountCents,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create checkout session");

      if (data.url) {
        window.location.href = data.url;
      } else if (data.mockCheckoutUrl) {
        window.location.href = data.mockCheckoutUrl;
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Purchase failed");
    } finally {
      setPurchasingProdId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      {/* Top Banner / Navigation */}
      <nav className="border-b border-slate-800/80 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50 px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="font-extrabold text-white text-lg tracking-tight hover:opacity-90">
              ARTISPRENEUR
            </Link>
            <span className="text-slate-600">/</span>
            <span className="text-xs font-mono bg-slate-800 text-slate-300 px-2.5 py-1 rounded-md">
              Storefront: {accountId}
            </span>
          </div>
          <Link
            href={`/connect/dashboard?accountId=${accountId}`}
            className="text-xs text-amber-400 hover:text-amber-300 font-semibold"
          >
            ← Back to Creator Hub
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="relative py-16 px-6 border-b border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <div className="inline-block px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold tracking-wider uppercase border border-emerald-500/20">
            Official Artist Store
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight">
            Exclusive Stems, Packs & Merch
          </h1>
          <p className="text-slate-400 text-sm md:text-base max-w-xl mx-auto">
            Directly support the artist. All payments are processed securely via Stripe Connect Direct Charges.
          </p>
        </div>
      </header>

      {/* Product Catalog Grid */}
      <main className="max-w-6xl mx-auto px-6 py-12">
        {loading ? (
          <div className="text-center py-20 text-slate-500">
            <div className="inline-block w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-sm">Loading artist products from Stripe...</p>
          </div>
        ) : error ? (
          <div className="max-w-md mx-auto p-6 rounded-2xl bg-rose-950/40 border border-rose-800/60 text-center space-y-3">
            <div className="text-rose-400 font-bold text-sm">Storefront Error</div>
            <p className="text-xs text-rose-300">{error}</p>
            <Link
              href="/connect/dashboard"
              className="inline-block mt-2 text-xs text-white bg-slate-800 px-4 py-2 rounded-lg"
            >
              Return to Connect Hub
            </Link>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-slate-800 rounded-3xl p-10 space-y-4">
            <h3 className="text-lg font-bold text-white">No products currently available</h3>
            <p className="text-slate-400 text-xs max-w-md mx-auto">
              This creator has not listed any active products on their connected account yet.
            </p>
            <Link
              href={`/connect/dashboard?accountId=${accountId}`}
              className="inline-block px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
            >
              Add Products in Dashboard
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {products.map((prod) => {
              const unitAmount = prod.default_price?.unit_amount || 0;
              const formattedPrice = `$${(unitAmount / 100).toFixed(2)}`;
              const isBuying = purchasingProdId === prod.id;

              return (
                <div
                  key={prod.id}
                  className="rounded-2xl bg-slate-900/90 border border-slate-800/80 p-6 flex flex-col justify-between space-y-6 shadow-xl hover:border-slate-700 transition duration-200"
                >
                  <div className="space-y-4">
                    {/* Placeholder artwork */}
                    <div className="w-full h-44 rounded-xl bg-gradient-to-br from-slate-800 to-slate-950 border border-slate-800 flex items-center justify-center p-4">
                      <div className="text-center space-y-1">
                        <span className="text-3xl">🎵</span>
                        <div className="text-[11px] font-mono text-slate-500 uppercase tracking-widest">
                          Audio & Master Stems
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-bold text-lg text-white leading-snug">{prod.name}</h3>
                        <span className="text-lg font-extrabold text-amber-400 whitespace-nowrap">
                          {formattedPrice}
                        </span>
                      </div>
                      {prod.description && (
                        <p className="text-slate-400 text-xs mt-2 leading-relaxed line-clamp-3">
                          {prod.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-slate-800/80">
                    <button
                      onClick={() => handleBuyProduct(prod)}
                      disabled={isBuying}
                      className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-amber-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {isBuying ? "Starting Checkout..." : `Buy Now • ${formattedPrice}`}
                    </button>
                    <div className="text-center text-[10px] text-slate-500">
                      ⚡ Direct Charge • Powered by Stripe Connect
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
