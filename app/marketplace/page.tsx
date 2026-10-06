"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { SERVICE_DOMAINS, ArtistServiceItem, ServiceCategory } from "@/lib/artist-economy";

export default function GrandMusicEconomyPage() {
  const [services, setServices] = useState<ArtistServiceItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | "all">("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [maxPriceFilter, setMaxPriceFilter] = useState<number | "">("");

  // Booking Modal State
  const [bookingService, setBookingService] = useState<ArtistServiceItem | null>(null);
  const [bookingUnits, setBookingUnits] = useState<number>(1);
  const [buyerEmail, setBuyerEmail] = useState<string>("");
  const [buyerName, setBuyerName] = useState<string>("");
  const [projectBpm, setProjectBpm] = useState<string>("");
  const [projectKey, setProjectKey] = useState<string>("");
  const [audioRefUrl, setAudioRefUrl] = useState<string>("");
  const [briefNotes, setBriefNotes] = useState<string>("");
  const [acceptSplitTerms, setAcceptSplitTerms] = useState<boolean>(true);
  const [bookingLoading, setBookingLoading] = useState<boolean>(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Fetch services from API
  const fetchServices = async () => {
    setLoading(true);
    try {
      let url = "/api/economy/services";
      const params = new URLSearchParams();
      if (selectedCategory !== "all") params.set("category", selectedCategory);
      if (searchQuery) params.set("q", searchQuery);
      if (maxPriceFilter) params.set("maxPrice", String(Number(maxPriceFilter) * 100));

      if (params.toString()) url += `?${params.toString()}`;

      const res = await fetch(url);
      const data = await res.json();
      if (res.ok && data.services) {
        setServices(data.services);
      }
    } catch (err) {
      console.error("Error loading services:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, [selectedCategory, searchQuery, maxPriceFilter]);

  // Handle Checkout Booking
  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingService) return;
    setBookingLoading(true);
    setBookingError(null);

    try {
      const res = await fetch(`/api/economy/services/${bookingService.id}/book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buyerEmail,
          buyerName,
          units: bookingUnits,
          projectBpm: projectBpm || undefined,
          projectKey: projectKey || undefined,
          audioReferenceUrl: audioRefUrl || undefined,
          briefNotes: briefNotes || "Standard commercial production request.",
          acceptSplitTerms,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Booking failed");

      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : "Error initiating checkout");
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      
      {/* Top Navigation */}
      <nav className="border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md sticky top-0 z-40 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="font-extrabold text-white text-xl tracking-tight">
              ARTISPRENEUR
            </Link>
            <span className="text-slate-600">/</span>
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-full">
              Music Creative Economy
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/connect/services/new"
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow-lg shadow-amber-500/20"
            >
              + List Your Service & Rates
            </Link>
            <Link
              href="/connect/dashboard"
              className="hidden sm:inline-flex px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
            >
              Creator Hub
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Banner */}
      <header className="py-16 md:py-20 px-6 border-b border-slate-800 bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 relative overflow-hidden">
        <div className="max-w-5xl mx-auto text-center space-y-5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-800/90 border border-slate-700 text-slate-300 text-xs font-medium">
            <span>⚡</span> Direct Charges & Split Agreements via Stripe Connect V2
          </div>
          <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight leading-tight">
            The Grand Economy for the Music Industry
          </h1>
          <p className="text-slate-400 text-sm md:text-lg max-w-3xl mx-auto leading-relaxed">
            Hire world-class vocal features, session guitarists & instrumentalists, license exclusive beats,
            and book commercial studio time with instant escrow protection.
          </p>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 max-w-4xl mx-auto">
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
              <div className="text-2xl font-extrabold text-amber-400">100%</div>
              <div className="text-xs text-slate-400 font-medium mt-0.5">Direct Artist Payouts</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
              <div className="text-2xl font-extrabold text-white">6 Categories</div>
              <div className="text-xs text-slate-400 font-medium mt-0.5">Vocals, Beats, Session, Studios</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
              <div className="text-2xl font-extrabold text-emerald-400">Lossless WAV</div>
              <div className="text-xs text-slate-400 font-medium mt-0.5">Dry/Wet Stems Included</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
              <div className="text-2xl font-extrabold text-indigo-400">Split Sheets</div>
              <div className="text-xs text-slate-400 font-medium mt-0.5">Automated Agreements</div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Marketplace Area */}
      <main className="max-w-7xl mx-auto px-6 py-10 space-y-8">
        
        {/* Category Pills Navigation */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
              selectedCategory === "all"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20"
                : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
            }`}
          >
            🔥 All Creative Services
          </button>
          {SERVICE_DOMAINS.map((domain) => (
            <button
              key={domain.id}
              onClick={() => setSelectedCategory(domain.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition flex items-center gap-1.5 ${
                selectedCategory === domain.id
                  ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20"
                  : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
              }`}
            >
              <span>{domain.icon}</span>
              <span>{domain.name}</span>
            </button>
          ))}
        </div>

        {/* Search & Filter Controls */}
        <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col md:flex-row gap-4 justify-between items-center">
          <div className="w-full md:w-96 relative">
            <input
              type="text"
              placeholder="Search features, guitar, beats, mixing, studios..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <label className="text-xs text-slate-400 font-medium whitespace-nowrap">Max Price ($):</label>
            <input
              type="number"
              placeholder="Any"
              value={maxPriceFilter}
              onChange={(e) => setMaxPriceFilter(e.target.value ? parseInt(e.target.value, 10) : "")}
              className="w-24 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
            {(searchQuery || maxPriceFilter !== "" || selectedCategory !== "all") && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setMaxPriceFilter("");
                  setSelectedCategory("all");
                }}
                className="text-xs text-amber-400 hover:text-amber-300 underline font-medium"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Services Grid */}
        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-xs text-slate-400">Loading grand music economy listings...</p>
          </div>
        ) : services.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-slate-800 rounded-3xl p-10 space-y-4">
            <h3 className="text-lg font-bold text-white">No services found</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              No creative listings matched your filter criteria. Try adjusting your query or list your own service.
            </p>
            <Link
              href="/connect/services/new"
              className="inline-block px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
            >
              List a Music Service
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((service) => {
              const formattedPrice = `$${(service.priceCents / 100).toFixed(2)}`;
              const pricingUnitLabel =
                service.pricingUnit === "per_hour"
                  ? "/ hour"
                  : service.pricingUnit === "per_verse"
                  ? "/ verse"
                  : service.pricingUnit === "per_track"
                  ? "/ track"
                  : "";

              return (
                <div
                  key={service.id}
                  className="rounded-2xl bg-slate-900 border border-slate-800/90 p-6 flex flex-col justify-between space-y-5 hover:border-slate-700 transition duration-200 shadow-xl"
                >
                  <div className="space-y-4">
                    {/* Header: Artist & Category */}
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                          {service.category.replace("_", " ")}
                        </span>
                        <h3 className="font-extrabold text-white text-base leading-snug mt-0.5">
                          {service.title}
                        </h3>
                        <div className="text-xs text-slate-400 font-medium flex items-center gap-1.5 mt-1">
                          <span className="text-slate-300 font-semibold">{service.artistName}</span>
                          {service.location && (
                            <>
                              <span className="text-slate-600">•</span>
                              <span className="text-slate-500 text-[11px]">{service.location}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="text-right whitespace-nowrap">
                        <div className="text-lg font-black text-amber-400">{formattedPrice}</div>
                        <div className="text-[10px] text-slate-500">{pricingUnitLabel}</div>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">
                      {service.description}
                    </p>

                    {/* Deliverables Tags */}
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Included Deliverables:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {service.deliverables.slice(0, 3).map((deliv, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-[10px] text-slate-300 font-mono"
                          >
                            ✓ {deliv}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Split & Turnaround Info */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                      <div>
                        ⏱ Turnaround: <span className="text-white font-medium">{service.turnaroundDays} days</span>
                      </div>
                      <div>
                        🤝 Split:{" "}
                        <span className="text-white font-medium">
                          {service.splitSheetPercentage && service.splitSheetPercentage > 0
                            ? `${service.splitSheetPercentage}%`
                            : "0% (Buyout)"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Booking CTA Button */}
                  <div className="pt-3">
                    <button
                      onClick={() => {
                        setBookingService(service);
                        setBookingUnits(1);
                        setBriefNotes("");
                        setBookingError(null);
                      }}
                      className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs transition shadow-lg shadow-amber-500/20"
                    >
                      Book Service • {formattedPrice}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Booking & Brief Submission Modal */}
      {bookingService && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="max-w-xl w-full max-h-[90vh] overflow-y-auto bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl space-y-6">
            
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Book Creative Service
                </span>
                <h3 className="text-xl font-extrabold text-white mt-1">
                  {bookingService.title}
                </h3>
                <p className="text-xs text-slate-400">Provider: {bookingService.artistName}</p>
              </div>
              <button
                onClick={() => setBookingService(null)}
                className="text-slate-400 hover:text-white text-xl font-bold p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="space-y-4">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Producer / Artist Name"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Your Email (for files & updates)</label>
                  <input
                    type="email"
                    required
                    placeholder="artist@example.com"
                    value={buyerEmail}
                    onChange={(e) => setBuyerEmail(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* Units / Quantity Selection */}
              {bookingService.pricingUnit !== "fixed" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Quantity / {bookingService.pricingUnit.replace("per_", "")}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={bookingUnits}
                    onChange={(e) => setBookingUnits(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              )}

              {/* Project Brief Inputs */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Track BPM (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. 140 BPM"
                    value={projectBpm}
                    onChange={(e) => setProjectBpm(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Key Signature (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. F# Minor"
                    value={projectKey}
                    onChange={(e) => setProjectKey(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Audio Reference URL (Drive/Dropbox/SoundCloud)</label>
                <input
                  type="url"
                  placeholder="https://dropbox.com/s/..."
                  value={audioRefUrl}
                  onChange={(e) => setAudioRefUrl(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Creative Brief & Instructions
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder={bookingService.requirementsPrompt || "Explain your vision, requested style, lyrics, or tracking requirements..."}
                  value={briefNotes}
                  onChange={(e) => setBriefNotes(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* Split sheet confirmation */}
              {bookingService.splitSheetPercentage && bookingService.splitSheetPercentage > 0 && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-950 border border-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptSplitTerms}
                    onChange={(e) => setAcceptSplitTerms(e.target.checked)}
                    className="mt-0.5 rounded text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-[11px] text-slate-300">
                    I agree to the requested <strong>{bookingService.splitSheetPercentage}% split</strong> on this work and will execute a split sheet agreement through Artispreneur upon delivery.
                  </span>
                </label>
              )}

              {/* Price Breakdown */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Artist Base Rate ({bookingUnits} units):</span>
                  <span className="text-white font-medium">
                    ${((bookingService.priceCents * bookingUnits) / 100).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Platform Protection & Escrow Fee (10%):</span>
                  <span className="text-emerald-400 font-medium">
                    ${Math.round(bookingService.priceCents * bookingUnits * 0.1) / 100}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-slate-800">
                  <span>Total Due:</span>
                  <span className="text-amber-400 font-extrabold text-base">
                    ${((bookingService.priceCents * bookingUnits) / 100).toFixed(2)}
                  </span>
                </div>
              </div>

              {bookingError && (
                <div className="p-3 rounded-lg bg-rose-950/80 text-rose-300 border border-rose-800 text-xs">
                  {bookingError}
                </div>
              )}

              <button
                type="submit"
                disabled={bookingLoading}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm transition shadow-lg shadow-amber-500/20 disabled:opacity-50"
              >
                {bookingLoading ? "Connecting to Stripe..." : "Proceed to Secure Stripe Checkout →"}
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
