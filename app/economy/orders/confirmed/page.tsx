"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function OrderConfirmedPageContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") || "cs_test_mock_123";
  const serviceId = searchParams.get("service_id") || "";
  const isDemo = searchParams.get("demo") === "true";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-6 md:p-12 flex items-center justify-center">
      <div className="max-w-2xl w-full p-8 md:p-10 rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl space-y-8">
        
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-3xl flex items-center justify-center mx-auto">
            ✓
          </div>
          <span className="text-xs font-bold tracking-wider text-emerald-400 uppercase">
            Order Confirmed & Escrow Funded
          </span>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Creative Service Project Room Active
          </h1>
          <p className="text-slate-400 text-xs md:text-sm max-w-md mx-auto">
            Payment has been securely processed to the artist&apos;s connected Stripe account. The artist has received your project brief and will deliver your stems within the agreed turnaround.
          </p>
        </div>

        {/* Order Identifier */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span>Stripe Checkout Session:</span>
            <span className="font-mono text-slate-200">{sessionId.slice(0, 24)}...</span>
          </div>
          {isDemo && (
            <div className="text-[11px] text-amber-400">
              ⚡ Demonstration Order — Created in offline development mode.
            </div>
          )}
        </div>

        {/* Production Milestones */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
            Production Milestones & Escrow Status
          </h3>
          <div className="space-y-2.5">
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-emerald-500/30 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span className="text-white font-semibold">1. Direct Charge Payment Verified</span>
              </div>
              <span className="text-emerald-400 font-bold text-[11px]">Completed</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-emerald-500/30 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span className="text-white font-semibold">2. Project Brief & References Logged</span>
              </div>
              <span className="text-emerald-400 font-bold text-[11px]">Completed</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-amber-500/30 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                <span className="text-white font-semibold">3. Artist Tracking & Stem Production</span>
              </div>
              <span className="text-amber-400 font-bold text-[11px]">In Production</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                <span>4. Deliverable Review & Lossless Stems Download</span>
              </div>
              <span className="text-[11px]">Pending Delivery</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 flex items-center justify-between text-xs text-slate-500">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-700" />
                <span>5. Automated Split Sheet Execution</span>
              </div>
              <span className="text-[11px]">Pending</span>
            </div>
          </div>
        </div>

        {/* Action CTAs */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href="/marketplace"
            className="flex-1 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs text-center transition"
          >
            ← Browse More Music Services
          </Link>
          <Link
            href="/connect/dashboard"
            className="flex-1 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs text-center transition shadow-lg shadow-amber-500/20"
          >
            Creator Dashboard
          </Link>
        </div>

      </div>
    </div>
  );
}

/**
 * useSearchParams() needs a Suspense boundary so the page can be prerendered
 * (Next.js missing-suspense-with-csr-bailout).
 */
export default function OrderConfirmedPage() {
  return (
    <Suspense fallback={null}>
      <OrderConfirmedPageContent />
    </Suspense>
  );
}
