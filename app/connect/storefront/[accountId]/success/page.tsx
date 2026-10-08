"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";

export default function StorefrontCheckoutSuccessPage() {
  return (
    <Suspense fallback={null}>
      <StorefrontCheckoutSuccessPageContent />
    </Suspense>
  );
}

function StorefrontCheckoutSuccessPageContent() {
  const params = useParams();
  const searchParams = useSearchParams();

  const accountId = (params?.accountId as string) || "";
  const sessionId = searchParams.get("session_id") || "";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6 font-sans">
      <div className="max-w-lg w-full p-8 md:p-10 rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-3xl flex items-center justify-center mx-auto">
          ✓
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
            Payment Successful
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white">
            Thank you for supporting the artist!
          </h1>
          <p className="text-slate-400 text-xs md:text-sm">
            Your purchase was processed directly on the artist&apos;s connected account.
          </p>
        </div>

        {sessionId && (
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-left space-y-1">
            <div className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider">
              Stripe Checkout Session:
            </div>
            <div className="font-mono text-xs text-slate-300 break-all">{sessionId}</div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href={`/connect/storefront/${accountId}`}
            className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition"
          >
            ← Back to Storefront
          </Link>
          <Link
            href={`/connect/dashboard?accountId=${accountId}`}
            className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
          >
            Creator Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
