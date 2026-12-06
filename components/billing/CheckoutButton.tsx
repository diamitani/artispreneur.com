"use client";

import { useState } from "react";

interface CheckoutButtonProps {
  slug: string;
  label: string;
  className?: string;
  billingCadence?: "monthly" | "annual";
}

/**
 * Starts a Stripe Checkout session for a product and redirects to it.
 * Anonymous users are sent to /login first (the API returns 401).
 */
export function CheckoutButton({ slug, label, className, billingCadence }: CheckoutButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(billingCadence ? { slug, billingCadence } : { slug }),
      });
      if (res.status === 401) {
        // Return the buyer to pricing after sign-in instead of dropping
        // them on the workspace home with the purchase forgotten.
        window.location.href = "/login?next=/pricing";
        return;
      }
      let data: { url?: string; error?: string } = {};
      try {
        data = await res.json();
      } catch {
        // non-JSON response — fall through to generic error
      }
      if (!res.ok) {
        throw new Error(data.error || "Checkout failed. Please try again.");
      }
      if (!data.url) {
        throw new Error("Checkout started but no payment page came back. Please try again.");
      }
      window.location.href = data.url;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Please try again."
      );
      setLoading(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className={className}
        aria-busy={loading}
      >
        {loading ? "Starting checkout…" : label}
      </button>
      {error && (
        <span role="alert" className="text-xs font-medium text-danger">
          {error}
        </span>
      )}
    </span>
  );
}
