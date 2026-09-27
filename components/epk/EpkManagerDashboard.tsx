"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  FileText,
  Plus,
  DownloadSimple,
  ShareNetwork,
  Sparkle,
  ArrowRight,
  Eye,
  Check,
  Copy,
  Trash,
  MusicNotes,
  User,
  MicrophoneStage,
  Broadcast,
  Article,
  Megaphone,
  Robot,
  SpinnerGap,
  PaperPlaneTilt,
} from "@phosphor-icons/react";
import {
  EpkCompiledPackage,
  EpkSubmissionInputs,
  EpkTemplateType,
  executeEpkBuilderPipeline,
} from "@/lib/epk/epk-builder-engine";

const STORAGE_KEY = "artispreneur.epk_packages.v1";

const TEMPLATES: { type: EpkTemplateType; label: string; desc: string; icon: typeof FileText }[] = [
  {
    type: "one_sheeter",
    label: "One-Sheeter EPK",
    desc: "Single-page summary with high-impact stats, 1-click audio streams, and booking contact.",
    icon: FileText,
  },
  {
    type: "general",
    label: "General EPK",
    desc: "Comprehensive artist narrative, discography table, reviews, and high-res media.",
    icon: MusicNotes,
  },
  {
    type: "booking",
    label: "Live & Booking EPK",
    desc: "Focused on venue draw, festival capacity, stage plot, and technical riders.",
    icon: MicrophoneStage,
  },
  {
    type: "media",
    label: "Press & Media EPK",
    desc: "Curated press quotes, editorial bios in 3 lengths, and high-res asset downloads.",
    icon: Article,
  },
  {
    type: "brand",
    label: "Brand & Partnership EPK",
    desc: "Social engagement scores, demographic reach, and sponsorship rate cards.",
    icon: Megaphone,
  },
];

const ARTIST_TYPES = [
  "Vocalist/Singer",
  "Emcee/Rapper",
  "Songwriter",
  "Producer",
  "Instrumentalist",
  "Engineer",
  "DJ",
  "Composer",
];

export default function EpkManagerDashboard() {
  const [epks, setEpks] = useState<EpkCompiledPackage[]>([]);
  const [selectedEpk, setSelectedEpk] = useState<EpkCompiledPackage | null>(null);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);
  const [isBuilding, setIsBuilding] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [previewTab, setPreviewTab] = useState<"interactive" | "enhanced_md" | "master_md">("interactive");

  // Form State
  const [formInputs, setFormInputs] = useState<EpkSubmissionInputs>({
    artistName: "",
    birthCity: "",
    currentCity: "",
    hometown: "",
    genreMain: "Hip-hop / R&B",
    genreAdditional: "",
    artistType: ["Vocalist/Singer", "Songwriter"],
    yearStarted: "2021",
    proRegistered: "Yes (BMI)",
    influences: "",
    musicTheme: "Soulful vocals, raw vulnerability, and punchy rhythmic bounce",
    artistIdentity: "Authentic sovereign storyteller with strong grassroots presence",
    pastCollaborations: "",
    performances: "Regional club appearances, underground showcases",
    pressLinks: [],
    spotifyLink: "https://spotify.com",
    appleMusicLink: "https://music.apple.com",
    soundcloudLink: "https://soundcloud.com",
    youtubeLink: "https://youtube.com",
    instagramLink: "https://instagram.com",
    tiktokLink: "https://tiktok.com",
    emailAddress: "",
    phoneNumber: "",
    website: "",
    technicalRider: "2 Wireless handheld mics, stereo DI box, 2 stage wedges.",
    performanceRider: "45-60 minute set capability with live stems or acoustic support.",
    hospitalityRider: "Still water, clean private dressing space.",
    draftBio: "",
  });

  const [chosenTemplate, setChosenTemplate] = useState<EpkTemplateType>("general");

  // Load from local storage or prefill sample
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setEpks(parsed);
        if (parsed.length > 0) setSelectedEpk(parsed[0]);
      } else {
        // Build initial sample EPK for Jay Rivers
        const sampleInputs: EpkSubmissionInputs = {
          artistName: "Jay Rivers",
          currentCity: "Chicago, IL",
          birthCity: "Chicago, IL",
          genreMain: "R&B / Soul",
          artistType: ["Vocalist/Singer", "Songwriter"],
          yearStarted: "2022",
          proRegistered: "Yes (BMI)",
          influences: "Stevie Wonder, Frank Ocean, D'Angelo, SZA",
          musicTheme: "Late-night confessions, Chicago soul, and lush vocal harmonies",
          artistIdentity: "Genre-blending vocalist championing sovereign creative ownership",
          emailAddress: "booking@jayriversmusic.com",
          spotifyLink: "https://open.spotify.com",
          instagramLink: "https://instagram.com/jayrivers",
          tiktokLink: "https://tiktok.com/@jayrivers",
          pressLinks: ["https://artispreneur.com/directory"],
          technicalRider: "2 Shure wireless mics, stereo backing track output, 2 wedge monitors.",
          performanceRider: "45-minute live set with DJ or 3-piece acoustic band.",
          draftBio: "Jay Rivers is a genre-blending R&B artist from Chicago whose music explores love, loss, and resilience through raw vocal storytelling.",
        };
        void executeEpkBuilderPipeline(sampleInputs, "general").then((pkg) => {
          setEpks([pkg]);
          setSelectedEpk(pkg);
          localStorage.setItem(STORAGE_KEY, JSON.stringify([pkg]));
        });
      }
    } catch {
      // ignore
    }
  }, []);

  const saveEpks = (list: EpkCompiledPackage[]) => {
    setEpks(list);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  };

  const handleRunBuilder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formInputs.artistName.trim() || !formInputs.emailAddress.trim()) {
      alert("Please provide at least Artist Name and Booking Email.");
      return;
    }

    setIsBuilding(true);
    try {
      const res = await fetch("/api/epk/build", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...formInputs,
          template: chosenTemplate,
        }),
      });

      const data = await res.json();
      if (data.success && data.epk) {
        const next = [data.epk, ...epks];
        saveEpks(next);
        setSelectedEpk(data.epk);
        setIsWizardOpen(false);
        setWizardStep(1);
      } else {
        // Fallback local execution
        const fallbackPkg = await executeEpkBuilderPipeline(formInputs, chosenTemplate);
        const next = [fallbackPkg, ...epks];
        saveEpks(next);
        setSelectedEpk(fallbackPkg);
        setIsWizardOpen(false);
        setWizardStep(1);
      }
    } catch (err) {
      console.error(err);
      const fallbackPkg = await executeEpkBuilderPipeline(formInputs, chosenTemplate);
      const next = [fallbackPkg, ...epks];
      saveEpks(next);
      setSelectedEpk(fallbackPkg);
      setIsWizardOpen(false);
      setWizardStep(1);
    } finally {
      setIsBuilding(false);
    }
  };

  const handleDownloadHtml = () => {
    if (!selectedEpk) return;
    const blob = new Blob([selectedEpk.htmlOutput], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${selectedEpk.inputs.artistName.toLowerCase().replace(/\s+/g, "-")}-epk.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    if (!selectedEpk) return;
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(selectedEpk.pdfPrintableHtml);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 500);
    }
  };

  const copyMarkdown = (content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedMarkdown(true);
    setTimeout(() => setCopiedMarkdown(false), 2000);
  };

  const copyShareLink = () => {
    if (!selectedEpk) return;
    const url = `${window.location.origin}/epk/profile`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const toggleArtistType = (type: string) => {
    setFormInputs((prev) => {
      const exists = prev.artistType.includes(type);
      return {
        ...prev,
        artistType: exists
          ? prev.artistType.filter((t) => t !== type)
          : [...prev.artistType, type],
      };
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="mb-8 flex flex-col justify-between gap-4 border-b border-line pb-6 md:flex-row md:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand">
            <Robot className="h-4 w-4" />
            <span>Autonomous EPK Builder Agent</span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            My Electronic Press Kits (EPKs)
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Creative resumes for talent bookers, festival talent buyers, press outlets, and brand sponsors.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setIsWizardOpen(true)}
            className="flex items-center gap-2 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            <Plus className="h-4 w-4" />
            <span>Create New EPK</span>
          </button>
          <Link
            href="/directory"
            className="flex items-center gap-2 rounded-ap border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink shadow-ap transition-colors hover:border-brand"
          >
            <span>Pitch Venues & Curators</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Main EPK Management Workspace */}
      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        {/* Left Sidebar: List of EPKs */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-soft">Your Generated Kits</h2>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-brand">
              {epks.length}
            </span>
          </div>

          <div className="space-y-2">
            {epks.map((epk) => (
              <button
                key={epk.id}
                type="button"
                onClick={() => setSelectedEpk(epk)}
                className={`w-full rounded-ap border p-4 text-left transition-all ${
                  selectedEpk?.id === epk.id
                    ? "border-brand bg-brand/5 shadow-ap"
                    : "border-line bg-card hover:border-brand/40"
                }`}
              >
                <div className="flex items-start justify-between">
                  <span className="font-display text-sm font-bold text-ink">{epk.inputs.artistName}</span>
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase text-brand">
                    {epk.templateType.replace("_", " ")}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-soft line-clamp-1">{epk.inputs.genreMain}</p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-ink-faint">
                  <span>{new Date(epk.createdAt).toLocaleDateString()}</span>
                  <span className="font-semibold text-emerald-500">Live & Ready</span>
                </div>
              </button>
            ))}
          </div>

          {/* Template Quick Explainer */}
          <div className="rounded-ap border border-line bg-muted/40 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink">Supported Formats</h3>
            <ul className="mt-2 space-y-1.5 text-xs text-ink-soft">
              <li>✓ <strong>Standalone HTML:</strong> Fully interactive with audio</li>
              <li>✓ <strong>PDF Print:</strong> Clean, high-contrast, for riders</li>
              <li>✓ <strong>Enhanced .MD:</strong> Structured for media partners</li>
            </ul>
          </div>
        </div>

        {/* Right Main Area: EPK Viewer & Actions */}
        {selectedEpk ? (
          <div className="space-y-6">
            {/* Top Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-ap border border-line bg-card p-4 shadow-ap">
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold text-ink">
                  {selectedEpk.inputs.artistName} EPK
                </span>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-500">
                  Verified Dossier
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  className="flex items-center gap-1.5 rounded-ap border border-line bg-muted/60 px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  <DownloadSimple className="h-3.5 w-3.5" />
                  <span>Download HTML</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="flex items-center gap-1.5 rounded-ap border border-line bg-muted/60 px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  <DownloadSimple className="h-3.5 w-3.5" />
                  <span>Download PDF</span>
                </button>

                <button
                  type="button"
                  onClick={copyShareLink}
                  className="flex items-center gap-1.5 rounded-ap bg-brand px-3.5 py-1.5 text-xs font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5" /> : <ShareNetwork className="h-3.5 w-3.5" />}
                  <span>{copiedLink ? "Link Copied" : "Share / Deploy"}</span>
                </button>
              </div>
            </div>

            {/* View Mode Switcher */}
            <div className="flex items-center gap-2 border-b border-line pb-3">
              <button
                type="button"
                onClick={() => setPreviewTab("interactive")}
                className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                  previewTab === "interactive"
                    ? "bg-brand text-white"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                Interactive Web View
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab("enhanced_md")}
                className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                  previewTab === "enhanced_md"
                    ? "bg-brand text-white"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                Enhanced Dossier (.md)
              </button>
              <button
                type="button"
                onClick={() => setPreviewTab("master_md")}
                className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
                  previewTab === "master_md"
                    ? "bg-brand text-white"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                Raw Submission Master (.md)
              </button>
            </div>

            {/* Content Display */}
            {previewTab === "interactive" && (
              <div className="overflow-hidden rounded-ap border border-line bg-card shadow-ap">
                <div className="border-b border-line bg-muted/60 px-4 py-2 text-xs text-ink-soft flex items-center justify-between">
                  <span>Live Preview (Responsive)</span>
                  <a
                    href="/epk/profile"
                    target="_blank"
                    className="text-brand font-semibold hover:underline"
                  >
                    Open in Full Window ↗
                  </a>
                </div>
                <iframe
                  srcDoc={selectedEpk.htmlOutput}
                  title="EPK Live Preview"
                  className="h-[680px] w-full border-0 bg-zinc-950"
                  sandbox="allow-scripts allow-same-origin"
                />
              </div>
            )}

            {previewTab === "enhanced_md" && (
              <div className="rounded-ap border border-line bg-card p-6 shadow-ap">
                <div className="flex items-center justify-between border-b border-line pb-4 mb-4">
                  <span className="text-xs font-semibold text-ink-soft">enhanced.md (Compiled by EPK Agent)</span>
                  <button
                    type="button"
                    onClick={() => copyMarkdown(selectedEpk.enhancedMarkdown)}
                    className="flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                  >
                    {copiedMarkdown ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedMarkdown ? "Copied" : "Copy Markdown"}</span>
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink">
                  {selectedEpk.enhancedMarkdown}
                </pre>
              </div>
            )}

            {previewTab === "master_md" && (
              <div className="rounded-ap border border-line bg-card p-6 shadow-ap">
                <div className="flex items-center justify-between border-b border-line pb-4 mb-4">
                  <span className="text-xs font-semibold text-ink-soft">master.md (Structured Inputs)</span>
                  <button
                    type="button"
                    onClick={() => copyMarkdown(selectedEpk.masterMarkdown)}
                    className="flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                  >
                    {copiedMarkdown ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedMarkdown ? "Copied" : "Copy Markdown"}</span>
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink">
                  {selectedEpk.masterMarkdown}
                </pre>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-ap border border-dashed border-line p-12 text-center">
            <p className="text-sm text-ink-soft">No EPK selected. Click &quot;Create New EPK&quot; to build your first creative resume.</p>
          </div>
        )}
      </div>

      {/* EPK BUILDER WIZARD MODAL */}
      {isWizardOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm overflow-y-auto">
          <div className="my-8 w-full max-w-2xl rounded-ap border border-line bg-card p-6 shadow-ap sm:p-8">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-brand">
                  Step {wizardStep} of 4 · EPK Builder Agent
                </span>
                <h3 className="font-display text-xl font-bold text-ink">
                  {wizardStep === 1 && "Artist Identity & Roots"}
                  {wizardStep === 2 && "Sound, Genre & Creative Role"}
                  {wizardStep === 3 && "Music, Socials & Press Links"}
                  {wizardStep === 4 && "Template & Final Assembly"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsWizardOpen(false)}
                className="text-ink-soft hover:text-ink"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRunBuilder} className="mt-6 space-y-4">
              {/* STEP 1: IDENTITY */}
              {wizardStep === 1 && (
                <div className="space-y-4 animate-fade-in">
                  <div>
                    <label className="block text-xs font-semibold text-ink">Artist or Stage Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Jay Rivers"
                      value={formInputs.artistName}
                      onChange={(e) => setFormInputs({ ...formInputs, artistName: e.target.value })}
                      className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink">Current City *</label>
                      <input
                        type="text"
                        placeholder="e.g. Chicago, IL"
                        value={formInputs.currentCity}
                        onChange={(e) => setFormInputs({ ...formInputs, currentCity: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink">Hometown (if different)</label>
                      <input
                        type="text"
                        placeholder="e.g. St. Louis, MO"
                        value={formInputs.hometown}
                        onChange={(e) => setFormInputs({ ...formInputs, hometown: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink">Year Started</label>
                      <input
                        type="text"
                        placeholder="e.g. 2021"
                        value={formInputs.yearStarted}
                        onChange={(e) => setFormInputs({ ...formInputs, yearStarted: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink">P.R.O. Status</label>
                      <input
                        type="text"
                        placeholder="BMI, ASCAP, SESAC, or None"
                        value={formInputs.proRegistered}
                        onChange={(e) => setFormInputs({ ...formInputs, proRegistered: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink">Direct Booking Email *</label>
                      <input
                        type="email"
                        required
                        placeholder="booking@artist.com"
                        value={formInputs.emailAddress}
                        onChange={(e) => setFormInputs({ ...formInputs, emailAddress: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink">Phone / Direct</label>
                      <input
                        type="tel"
                        placeholder="(555) 000-0000"
                        value={formInputs.phoneNumber}
                        onChange={(e) => setFormInputs({ ...formInputs, phoneNumber: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: GENRE & CREATIVE ROLE */}
              {wizardStep === 2 && (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink">Main Genre *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. R&B / Soul"
                        value={formInputs.genreMain}
                        onChange={(e) => setFormInputs({ ...formInputs, genreMain: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink">Additional Sub-genres</label>
                      <input
                        type="text"
                        placeholder="e.g. Neo-Soul, Trap Soul"
                        value={formInputs.genreAdditional}
                        onChange={(e) => setFormInputs({ ...formInputs, genreAdditional: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                      Artist Types / Roles (select all that apply)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {ARTIST_TYPES.map((type) => {
                        const active = formInputs.artistType.includes(type);
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() => toggleArtistType(type)}
                            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                              active
                                ? "bg-brand text-white shadow-ap"
                                : "border border-line bg-muted/40 text-ink-soft hover:border-brand hover:text-brand"
                            }`}
                          >
                            {type}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink">Musical Influences</label>
                    <input
                      type="text"
                      placeholder="e.g. Stevie Wonder, Frank Ocean, SZA"
                      value={formInputs.influences}
                      onChange={(e) => setFormInputs({ ...formInputs, influences: e.target.value })}
                      className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink">Music Theme / Sonic Description</label>
                    <textarea
                      rows={2}
                      placeholder="Describe your sonic textures and emotional feel..."
                      value={formInputs.musicTheme}
                      onChange={(e) => setFormInputs({ ...formInputs, musicTheme: e.target.value })}
                      className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* STEP 3: LINKS & PROOF */}
              {wizardStep === 3 && (
                <div className="space-y-4 animate-fade-in">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink">Spotify Link</label>
                      <input
                        type="url"
                        placeholder="https://open.spotify.com/artist/..."
                        value={formInputs.spotifyLink}
                        onChange={(e) => setFormInputs({ ...formInputs, spotifyLink: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink">Apple Music Link</label>
                      <input
                        type="url"
                        placeholder="https://music.apple.com/..."
                        value={formInputs.appleMusicLink}
                        onChange={(e) => setFormInputs({ ...formInputs, appleMusicLink: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink">Instagram Link</label>
                      <input
                        type="url"
                        placeholder="https://instagram.com/..."
                        value={formInputs.instagramLink}
                        onChange={(e) => setFormInputs({ ...formInputs, instagramLink: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink">TikTok Link</label>
                      <input
                        type="url"
                        placeholder="https://tiktok.com/@..."
                        value={formInputs.tiktokLink}
                        onChange={(e) => setFormInputs({ ...formInputs, tiktokLink: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink">Technical Rider (Gear & Stage)</label>
                    <input
                      type="text"
                      placeholder="e.g. 2 Wireless handhelds, stereo DI box, 2 monitors"
                      value={formInputs.technicalRider}
                      onChange={(e) => setFormInputs({ ...formInputs, technicalRider: e.target.value })}
                      className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink">Artist Bio Draft (Optional)</label>
                    <textarea
                      rows={3}
                      placeholder="Leave blank to let Artie generate all 3 bio versions automatically..."
                      value={formInputs.draftBio}
                      onChange={(e) => setFormInputs({ ...formInputs, draftBio: e.target.value })}
                      className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* STEP 4: TEMPLATE & BUILD */}
              {wizardStep === 4 && (
                <div className="space-y-4 animate-fade-in">
                  <p className="text-xs font-semibold text-ink-soft">
                    Choose the primary template layout for your creative resume:
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {TEMPLATES.map((tmpl) => (
                      <button
                        key={tmpl.type}
                        type="button"
                        onClick={() => setChosenTemplate(tmpl.type)}
                        className={`rounded-ap border p-4 text-left transition-all ${
                          chosenTemplate === tmpl.type
                            ? "border-brand bg-brand/5 shadow-ap"
                            : "border-line bg-muted/30 hover:border-brand/40"
                        }`}
                      >
                        <tmpl.icon className={`h-5 w-5 ${chosenTemplate === tmpl.type ? "text-brand" : "text-ink-soft"}`} />
                        <h4 className="mt-2 text-sm font-bold text-ink">{tmpl.label}</h4>
                        <p className="mt-1 text-xs text-ink-soft">{tmpl.desc}</p>
                      </button>
                    ))}
                  </div>

                  <div className="rounded-ap border border-brand/20 bg-brand/5 p-4 text-xs text-ink-soft">
                    <span className="font-semibold text-brand">Pipeline Execution:</span> When you click &quot;Generate EPK&quot;, Artie will compile your <code className="font-mono text-ink">master.md</code>, extract streaming metadata, calculate engagement scores, generate 3 bio variants, and output standalone HTML and print-ready PDF files.
                  </div>
                </div>
              )}

              {/* Modal Step Navigation Controls */}
              <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
                {wizardStep > 1 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep((s) => s - 1)}
                    className="rounded px-4 py-2 text-xs font-semibold text-ink-soft hover:bg-muted"
                  >
                    ← Back
                  </button>
                ) : (
                  <span />
                )}

                {wizardStep < 4 ? (
                  <button
                    type="button"
                    onClick={() => setWizardStep((s) => s + 1)}
                    className="rounded bg-brand px-5 py-2.5 text-xs font-semibold text-white shadow-ap hover:bg-brand-deep"
                  >
                    Next Step →
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isBuilding}
                    className="flex items-center gap-2 rounded bg-brand px-6 py-2.5 text-xs font-semibold text-white shadow-ap hover:bg-brand-deep disabled:opacity-60"
                  >
                    {isBuilding ? (
                      <>
                        <SpinnerGap className="h-4 w-4 animate-spin" />
                        <span>Compiling EPK Pipeline...</span>
                      </>
                    ) : (
                      <>
                        <Sparkle className="h-4 w-4" />
                        <span>Generate Electronic Press Kit</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
