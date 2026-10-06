"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SERVICE_DOMAINS, ServiceCategory } from "@/lib/artist-economy";

export default function CreateServiceListingPage() {
  const router = useRouter();

  // Form State
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory>("session_musician");
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>("guitar");
  const [title, setTitle] = useState<string>("Session Electric Guitar Solo & Rhythm Stems");
  const [description, setDescription] = useState<string>(
    "Custom guitar tracking on Fender Stratocaster & Gibson 335. Clean DI + Mic'd stereo tube amp stems.",
  );
  const [priceDollars, setPriceDollars] = useState<number>(175);
  const [pricingUnit, setPricingUnit] = useState<"fixed" | "per_hour" | "per_day" | "per_track" | "per_verse">("per_track");
  const [turnaroundDays, setTurnaroundDays] = useState<number>(3);
  const [revisionsIncluded, setRevisionsIncluded] = useState<number>(2);
  const [deliverablesText, setDeliverablesText] = useState<string>("24-bit 48kHz WAV, Dry DI Stem, Wet Amped Stems, Solo & Rhythm Passes");
  const [requirementsPrompt, setRequirementsPrompt] = useState<string>(
    "Please provide track BPM, Key signature, audio reference, and instructions.",
  );
  const [splitPercentage, setSplitPercentage] = useState<number>(0);
  const [location, setLocation] = useState<string>("Remote / Worldwide");
  const [stripeAccountId, setStripeAccountId] = useState<string>("");

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Active Category Meta
  const activeDomain = SERVICE_DOMAINS.find((d) => d.id === selectedCategory) || SERVICE_DOMAINS[0];

  const handleCategoryChange = (cat: ServiceCategory) => {
    setSelectedCategory(cat);
    const domain = SERVICE_DOMAINS.find((d) => d.id === cat);
    if (domain && domain.subcategories.length > 0) {
      setSelectedSubcategory(domain.subcategories[0].id);
      setDeliverablesText(domain.subcategories[0].defaultDeliverables.join(", "));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const deliverablesArray = deliverablesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const targetStripeAccount = stripeAccountId.trim() || "acct_demo_creator_hub";

      const res = await fetch("/api/economy/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stripeAccountId: targetStripeAccount.startsWith("acct_") ? targetStripeAccount : "acct_demo_" + targetStripeAccount,
          title,
          category: selectedCategory,
          subcategory: selectedSubcategory,
          description,
          priceCents: Math.round(priceDollars * 100),
          currency: "usd",
          pricingUnit,
          turnaroundDays,
          revisionsIncluded,
          deliverables: deliverablesArray,
          requirementsPrompt,
          splitSheetPercentage: splitPercentage,
          location,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create service listing");

      setSuccessMsg("🎉 Service listing published successfully to the Grand Music Economy Marketplace!");
      setTimeout(() => {
        router.push("/marketplace");
      }, 1500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error creating service");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans p-6 md:p-12">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Navigation & Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-6">
          <div>
            <Link href="/marketplace" className="text-xs text-amber-400 hover:text-amber-300 font-semibold mb-2 inline-block">
              ← Back to Grand Marketplace
            </Link>
            <h1 className="text-3xl font-extrabold text-white tracking-tight">
              List a Music Creative Service
            </h1>
            <p className="text-slate-400 text-xs md:text-sm mt-1">
              Monetize your vocal features, beat leases, instrument session tracks, or studio lockout time with automated Stripe Connect payouts.
            </p>
          </div>
          <Link
            href="/connect/dashboard"
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition"
          >
            Connect Dashboard
          </Link>
        </div>

        {/* Builder Form */}
        <form onSubmit={handleSubmit} className="p-6 md:p-8 rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl space-y-8">
          
          {/* 1. Category Selection */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
              1. Choose Service Domain
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {SERVICE_DOMAINS.map((domain) => (
                <button
                  key={domain.id}
                  type="button"
                  onClick={() => handleCategoryChange(domain.id)}
                  className={`p-3.5 rounded-2xl border text-left transition flex flex-col justify-between space-y-2 ${
                    selectedCategory === domain.id
                      ? "bg-amber-500/10 border-amber-500 text-white shadow-lg shadow-amber-500/10"
                      : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                  }`}
                >
                  <span className="text-2xl">{domain.icon}</span>
                  <div>
                    <div className="font-bold text-xs text-white">{domain.name}</div>
                    <div className="text-[10px] text-slate-500 line-clamp-1">{domain.tagline}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Subcategory & Title */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Subcategory Type</label>
              <select
                value={selectedSubcategory}
                onChange={(e) => setSelectedSubcategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {activeDomain.subcategories.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Service Listing Title</label>
              <input
                type="text"
                required
                placeholder="e.g. 16-Bar Hip-Hop Verse Feature w/ U87"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
              </input>
            </div>
          </div>

          {/* 3. Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Description & Gear / Credentials
            </label>
            <textarea
              rows={3}
              required
              placeholder="Detail your equipment (microphones, guitars, outboard gear), experience, and what makes your sound unique..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* 4. Pricing & Rates */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Price (USD $)</label>
              <input
                type="number"
                min="5"
                required
                value={priceDollars}
                onChange={(e) => setPriceDollars(parseFloat(e.target.value) || 0)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Pricing Unit Model</label>
              <select
                value={pricingUnit}
                onChange={(e) => setPricingUnit(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="fixed">Fixed Price per Order</option>
                <option value="per_track">Per Track / Song</option>
                <option value="per_hour">Per Hour (Studios/Sessions)</option>
                <option value="per_verse">Per Verse (Features)</option>
                <option value="per_day">Per Day Lockout</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Turnaround Days</label>
              <input
                type="number"
                min="1"
                max="30"
                required
                value={turnaroundDays}
                onChange={(e) => setTurnaroundDays(parseInt(e.target.value, 10) || 1)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* 5. Deliverables & Split terms */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Included Deliverables (comma-separated)
              </label>
              <input
                type="text"
                required
                value={deliverablesText}
                onChange={(e) => setDeliverablesText(e.target.value)}
                placeholder="24-bit WAV, Dry Stems, Wet Stems, MIDI"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Split Sheet Request (%) — Optional
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={splitPercentage}
                onChange={(e) => setSplitPercentage(parseFloat(e.target.value) || 0)}
                placeholder="0% = Full buyout; 20% = Master/Publishing split"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {/* 6. Stripe Connect Account ID */}
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex justify-between items-center">
              <label className="block text-xs font-bold text-amber-400 uppercase tracking-wider">
                Payout Destination: Stripe Connected Account ID
              </label>
              <Link href="/connect/dashboard" className="text-[11px] text-slate-400 hover:text-white underline">
                Find / Create Account ID ↗
              </Link>
            </div>
            <input
              type="text"
              placeholder="acct_123..."
              value={stripeAccountId}
              onChange={(e) => setStripeAccountId(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            <p className="text-[11px] text-slate-500">
              Payments from buyers will be directly routed to this Stripe account minus the platform fee (10%).
            </p>
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-950/80 text-rose-300 border border-rose-800 text-xs">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-950/80 text-emerald-300 border border-emerald-800 text-xs">
              {successMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm transition shadow-lg shadow-amber-500/20 disabled:opacity-50"
          >
            {submitting ? "Publishing Listing..." : "Publish Service to Marketplace →"}
          </button>
        </form>

      </div>
    </div>
  );
}
