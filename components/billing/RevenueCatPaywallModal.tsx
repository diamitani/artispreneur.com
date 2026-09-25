"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRevenueCat } from "./RevenueCatProvider";

interface RevenueCatPaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  offeringId?: string;
}

export function RevenueCatPaywallModal({
  isOpen,
  onClose,
  offeringId,
}: RevenueCatPaywallModalProps) {
  const { presentWebPaywall, isPro, isConfigured } = useRevenueCat();
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Auto-close if the user achieves Pro entitlement
  useEffect(() => {
    if (isOpen && isPro) {
      onClose();
    }
  }, [isOpen, isPro, onClose]);

  useEffect(() => {
    const container = containerRef.current;
    if (!isOpen || !container || !isConfigured) return;

    let isMounted = true;
    setLoading(true);
    setError(null);

    presentWebPaywall(container, offeringId)
      .catch((err) => {
        if (isMounted) {
          setError(
            err?.message ||
              "Could not load the RevenueCat paywall. Please check your network or offering configuration."
          );
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
      if (container) {
        container.innerHTML = "";
      }
    };
  }, [isOpen, offeringId, isConfigured, presentWebPaywall]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-[#18181b] border border-zinc-700 shadow-2xl text-white">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-3 w-3 rounded-full bg-brand animate-pulse" />
            <h3 className="font-display font-semibold text-lg text-zinc-100">
              Unlock Artispreneur Pro
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-16 text-zinc-400 gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
            <p className="text-sm">Loading plans & pricing…</p>
          </div>
        )}

        {/* Error Fallback */}
        {error && !loading && (
          <div className="p-8 text-center">
            <p className="text-sm text-red-400 mb-4">{error}</p>
            <button
              onClick={onClose}
              className="rounded-ap bg-zinc-800 px-5 py-2 text-sm font-semibold text-white hover:bg-zinc-700"
            >
              Close
            </button>
          </div>
        )}

        {/* Paywall Container Host */}
        <div ref={containerRef} className="p-2 min-h-[380px]" />
      </div>
    </div>
  );
}
