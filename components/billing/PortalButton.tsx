"use client";

import { useState } from "react";

interface PortalButtonProps {
  label?: string;
  className?: string;
}

/**
 * Opens the Stripe customer billing portal (manage subscription, update
 * payment method, download invoices). Anonymous users are sent to /login.
 */
export function PortalButton({
  label = "Manage billing",
  className,
}: PortalButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/portal", { method: "POST" });
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      let data: { url?: string; error?: string } = {};
      try {
        data = await res.json();
      } catch {
        // non-JSON response — fall through to generic error
      }
      if (!res.ok) {
        throw new Error(data.error || "Could not open the billing portal. Please try again.");
      }
      if (!data.url) {
        throw new Error("Billing portal unavailable right now. Please try again.");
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
        {loading ? "Opening portal…" : label}
      </button>
      {error && (
        <span role="alert" className="text-xs font-medium text-danger">
          {error}
        </span>
      )}
    </span>
  );
}
