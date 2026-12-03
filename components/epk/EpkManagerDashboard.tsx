"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import EpkPhotoEditor from "./EpkPhotoEditor";
import EpkDesignEditor from "./EpkDesignEditor";
import {
  FileText,
  Plus,
  DownloadSimple,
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
  Globe,
} from "@phosphor-icons/react";
import {
  EpkCompiledPackage,
  EpkSubmissionInputs,
  EpkRelease,
  EpkTemplateType,
  missingRequiredFields,
} from "@/lib/epk/epk-builder-engine";
import { EPK_VIEWS, executeEpkKitPipeline } from "@/lib/epk/epk-kit";

const STORAGE_KEY = "artispreneur.epk_packages.v1";
const isOldEpk = (pkg: EpkCompiledPackage) => (pkg.generationVersion ?? 0) < 2;

const TEMPLATES: { type: EpkTemplateType; label: string; desc: string; icon: typeof FileText }[] = [
  {
    type: "kit",
    label: "Complete EPK Kit (recommended)",
    desc: "One file with General, Booking, Media and Brand views, a PDF per view, a brief and a discography CSV.",
    icon: Sparkle,
  },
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
  {
    type: "website",
    label: "Artist Website (one-page site)",
    desc: "A one-page artist site you can publish live at your own Artispreneur address and share with anyone.",
    icon: Globe,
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
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [previewTab, setPreviewTab] = useState<"interactive" | "enhanced_md" | "master_md">("interactive");

  // Form State
  const [formInputs, setFormInputs] = useState<EpkSubmissionInputs>({
    artistName: "",
    birthCity: "",
    currentCity: "",
    hometown: "",
    genreMain: "",
    genreAdditional: "",
    artistType: [],
    yearStarted: "",
    proRegistered: "",
    influences: "",
    musicTheme: "",
    artistIdentity: "",
    pastCollaborations: "",
    performances: "",
    pressLinks: [],
    spotifyLink: "",
    appleMusicLink: "",
    soundcloudLink: "",
    youtubeLink: "",
    instagramLink: "",
    tiktokLink: "",
    emailAddress: "",
    phoneNumber: "",
    website: "",
    technicalRider: "",
    performanceRider: "",
    hospitalityRider: "",
    draftBio: "",
  });

  const [chosenTemplate, setChosenTemplate] = useState<EpkTemplateType>("kit");
  const [latestRelease, setLatestRelease] = useState<EpkRelease>({ title: "", type: "Single", year: "", url: "", coverUrl: "" });
  const [buildError, setBuildError] = useState("");
  const [previewHtml, setPreviewHtml] = useState("");

  // Live visual preview on the template step: the real engine renders the
  // artist's own answers. With no name yet there is nothing to preview.
  useEffect(() => {
    if (!isWizardOpen || wizardStep !== 4) return;
    if (!formInputs.artistName.trim()) {
      setPreviewHtml("");
      return;
    }
    let cancelled = false;
    const source: EpkSubmissionInputs = { ...formInputs, releases: latestRelease.title.trim() ? [latestRelease] : [] };
    executeEpkKitPipeline(source, chosenTemplate)
      .then((pkg) => { if (!cancelled) setPreviewHtml(pkg.htmlOutput); })
      .catch(() => { if (!cancelled) setPreviewHtml(""); });
    return () => { cancelled = true; };
  }, [isWizardOpen, wizardStep, chosenTemplate, formInputs, latestRelease]);

  const [storageError, setStorageError] = useState("");
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [legacyDrafts, setLegacyDrafts] = useState<EpkCompiledPackage[]>([]);
  const [userId, setUserId] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch("/api/epk/packages", { cache: "no-store" });
        if (!res.ok) throw new Error((await res.json()).error || "Could not load EPKs");
        const data = await res.json();
        if (!mounted) return;
        setUserId(data.userId);
        setLoaded(true);
        setEpks(data.packages);
        const requestedId = new URLSearchParams(window.location.search).get("epk");
        setSelectedEpk(data.packages.find((pkg: EpkCompiledPackage) => pkg.id === requestedId) || data.packages[0] || null);
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) {
          const drafts = parsed.filter((pkg: EpkCompiledPackage) => pkg?.id &&
            !(pkg.inputs?.artistName === "Jay Rivers" && pkg.inputs?.emailAddress === "booking@jayriversmusic.com") &&
            !data.packages.some((saved: EpkCompiledPackage) => saved.id === pkg.id));
          if (drafts.length && !localStorage.getItem(`artispreneur.epk_import_decision.${data.userId}`)) setLegacyDrafts(drafts);
        }
      } catch (error) {
        if (mounted) setStorageError(error instanceof Error ? error.message : "Could not load EPKs");
      } finally { if (mounted) setLoading(false); }
    })();
    return () => { mounted = false; };
  }, []);

  const saveEpk = async (pkg: EpkCompiledPackage) => {
    const res = await fetch("/api/epk/packages", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ package: pkg }),
    });
    if (!res.ok) throw new Error((await res.json()).error || "Could not save EPK");
    setEpks((current) => [pkg, ...current.filter((item) => item.id !== pkg.id)]);
    setSelectedEpk(pkg);
    setStorageError("");
  };

  const decideLegacyImport = async (importDrafts: boolean) => {
    if (!userId) return;
    if (importDrafts) {
      try {
        for (const pkg of legacyDrafts) await saveEpk(pkg);
      } catch (error) {
        setStorageError(`Import stopped: ${error instanceof Error ? error.message : "could not save a draft"}. Retry to finish.`);
        return;
      }
    }
    localStorage.setItem(`artispreneur.epk_import_decision.${userId}`, importDrafts ? "imported" : "declined");
    setLegacyDrafts([]);
  };

  const handleRunBuilder = async (e: React.FormEvent) => {
    e.preventDefault();
    const submission: EpkSubmissionInputs = {
      ...formInputs,
      releases: latestRelease.title.trim() ? [latestRelease] : [],
    };
    const missing = missingRequiredFields(submission);
    if (missing.length) {
      const labels: Record<string, string> = { artistName: "Artist name", genreMain: "Main genre", emailAddress: "a valid booking email" };
      setBuildError(`Please add ${missing.map((m) => labels[m] || m).join(", ")}.`);
      setWizardStep(missing.includes("genreMain") && !missing.includes("artistName") && !missing.includes("emailAddress") ? 2 : 1);
      return;
    }

    setBuildError("");
    setIsBuilding(true);
    try {
      let pkg: EpkCompiledPackage | null = null;
      try {
        const res = await fetch("/api/epk/build", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...submission, template: chosenTemplate }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success && data.epk) pkg = data.epk;
        else if (res.status === 422) {
          setBuildError(`Missing: ${(data.missing || []).join(", ")}`);
          return;
        }
      } catch { /* network error — build locally below */ }
      // Same engine runs in the browser when the server is rate-limited or offline.
      if (!pkg) pkg = await executeEpkKitPipeline(submission, chosenTemplate);
      await saveEpk(pkg);
      setIsWizardOpen(false);
      setWizardStep(1);
    } catch (err) {
      console.error(err);
      setStorageError(err instanceof Error ? err.message : "Could not save EPK");
    } finally {
      setIsBuilding(false);
    }
  };

  const regenerateSelectedEpk = async () => {
    if (!selectedEpk || !isOldEpk(selectedEpk) || isRegenerating) return;
    setIsRegenerating(true);
    try {
      if (!selectedEpk.inputs?.artistName || !selectedEpk.inputs?.emailAddress) throw new Error("Saved artist answers are incomplete. Create a new EPK instead.");
      // Rebuild from the artist's saved intake, not the old fabricated outputs.
      const rebuilt = await executeEpkKitPipeline(selectedEpk.inputs, selectedEpk.templateType);
      await saveEpk({ ...rebuilt, id: selectedEpk.id, createdAt: selectedEpk.createdAt });
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Could not regenerate EPK");
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleDownloadHtml = () => {
    if (!selectedEpk || isOldEpk(selectedEpk)) return;
    const blob = new Blob([selectedEpk.htmlOutput], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = selectedEpk.fileNames?.html || `${selectedEpk.inputs.artistName.toLowerCase().replace(/\s+/g, "-")}-epk.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");

  const handlePublish = async (publish: boolean) => {
    if (!selectedEpk || isOldEpk(selectedEpk)) return;
    setIsPublishing(true);
    setPublishError("");
    try {
      const res = await fetch("/api/epk/publish", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: selectedEpk.id, publish }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not publish");
      if (publish) {
        const updated: EpkCompiledPackage = {
          ...selectedEpk,
          website: { published: true, slug: data.slug, publishedHtml: "", publishedAt: new Date().toISOString() },
        };
        setEpks((current) => current.map((item) => (item.id === updated.id ? updated : item)));
        setSelectedEpk(updated);
      } else {
        const updated: EpkCompiledPackage = {
          ...selectedEpk,
          website: selectedEpk.website ? { ...selectedEpk.website, published: false } : undefined,
        };
        setEpks((current) => current.map((item) => (item.id === updated.id ? updated : item)));
        setSelectedEpk(updated);
      }
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : "Could not publish");
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDownloadCsv = () => {
    if (!selectedEpk?.discographyCsv) return;
    const blob = new Blob([selectedEpk.discographyCsv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = selectedEpk.fileNames?.discography || "discography.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadBrief = () => {
    if (!selectedEpk?.briefMarkdown) return;
    const blob = new Blob([selectedEpk.briefMarkdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = selectedEpk.fileNames?.brief || "epk_brief.md";
    link.click();
    URL.revokeObjectURL(url);
  };

  // Download the saved design directly. No print dialog or popup timing race.
  const handlePrintPdf = (view = "general") => {
    if (!selectedEpk || isOldEpk(selectedEpk)) return;
    window.location.assign(`/api/epk/packages/${encodeURIComponent(selectedEpk.id)}/pdf?view=${encodeURIComponent(view)}`);
  };

  const copyMarkdown = (content: string) => {
    if (!selectedEpk || isOldEpk(selectedEpk)) return;
    navigator.clipboard.writeText(content);
    setCopiedMarkdown(true);
    setTimeout(() => setCopiedMarkdown(false), 2000);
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
            <span>EPK Builder</span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            My Electronic Press Kits (EPKs)
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Build an EPK for talent bookers, press, and sponsors. Kits save privately to your account and sync across devices. Download the designed HTML or PDF and review it before sharing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setIsWizardOpen(true)}
            disabled={!loaded || !!storageError}
            className="flex items-center gap-2 rounded-ap bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            <Plus className="h-4 w-4" />
            <span>Create New EPK</span>
          </button>
          <Link
            href="/epk/pat-dia"
            target="_blank"
            className="flex items-center gap-2 rounded-ap border border-brand/50 bg-brand/5 px-4 py-2.5 text-sm font-semibold text-brand shadow-ap transition-colors hover:bg-brand/10"
            title="Inspect the 94/100 Label-Grade reference EPK for Pat Dia"
          >
            <FileText className="h-4 w-4" />
            <span>Reference Kit (Pat Dia)</span>
          </Link>
          <Link
            href="/app/shop/directory"
            className="flex items-center gap-2 rounded-ap border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink shadow-ap transition-colors hover:border-brand"
          >
            <span>Pitch Venues & Curators</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {loading && <p className="mb-4 text-sm text-ink-soft">Loading your EPKs...</p>}
      {storageError && <p role="alert" className="mb-4 rounded-ap border border-red-500 p-3 text-sm text-red-600">{storageError} Your changes are not confirmed saved.</p>}
      {legacyDrafts.length > 0 && <div className="mb-5 rounded-ap border border-brand p-4 text-sm text-ink">
        <p>This browser has {legacyDrafts.length} older EPK draft(s) with no account owner. Import these drafts into this account?</p>
        <div className="mt-3 flex gap-3"><button type="button" className="rounded-ap bg-brand px-3 py-2 text-white" onClick={() => void decideLegacyImport(true)}>Import into my account</button>
        <button type="button" className="rounded-ap border border-line px-3 py-2" onClick={() => void decideLegacyImport(false)}>No, leave them on this browser</button></div>
      </div>}
      {/* Main EPK Management Workspace */}
      {loaded && <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        {/* Left Sidebar: List of EPKs */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-ink-soft">My saved EPKs</h2>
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
                  <span className="font-semibold text-emerald-500">{epk.qa?.readiness?.stage === "0" ? "Saved draft" : "Saved to account"}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Template Quick Explainer */}
          <div className="rounded-ap border border-line bg-muted/40 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink">Supported Formats</h3>
            <ul className="mt-2 space-y-1.5 text-xs text-ink-soft">
              <li>✓ <strong>Standalone HTML:</strong> Artist-supplied content and links</li>
              <li>✓ <strong>Designed PDF:</strong> Direct download from your saved kit</li>
              <li>✓ <strong>Enhanced .MD:</strong> Structured for media partners</li>
            </ul>
          </div>
        </div>

        {/* Right Main Area: EPK Viewer & Actions */}
        {selectedEpk ? (
          <div className="space-y-6">
            {isOldEpk(selectedEpk) && (
              <div role="alert" className="rounded-ap border border-amber-500 bg-amber-500/10 p-4 text-sm text-ink">
                <p className="font-bold">This older EPK may contain invented claims. Preview, downloads, and copying are disabled.</p>
                <p className="mt-1">Regenerate it from your saved answers, then review the new kit before sharing.</p>
                <button type="button" disabled={isRegenerating} onClick={() => void regenerateSelectedEpk()}
                  className="mt-3 rounded-ap bg-brand px-4 py-2 font-semibold text-white disabled:opacity-50">
                  {isRegenerating ? "Regenerating..." : "Regenerate EPK"}
                </button>
              </div>
            )}
            {!isOldEpk(selectedEpk) && <EpkDesignEditor key={selectedEpk.id + (selectedEpk.creativeDirection?.family || "legacy")} pkg={selectedEpk} onSave={saveEpk} />}
            {!isOldEpk(selectedEpk) && <EpkPhotoEditor key={selectedEpk.id + selectedEpk.htmlOutput.length} pkg={selectedEpk} onSave={saveEpk} />}
            {/* Top Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-ap border border-line bg-card p-4 shadow-ap">
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold text-ink">
                  {selectedEpk.inputs.artistName} EPK
                </span>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-500">
                  {isOldEpk(selectedEpk) ? "Needs regeneration" : selectedEpk.qa?.readiness?.stage === "0" ? "Saved draft" : "Private account EPK"}
                </span>
              </div>

              {!isOldEpk(selectedEpk) && <div className="flex flex-wrap items-center gap-2">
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
                  onClick={() => handlePublish(!selectedEpk.website?.published)}
                  disabled={isPublishing}
                  className="flex items-center gap-1.5 rounded-ap border border-line bg-muted/60 px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand disabled:opacity-60"
                >
                  {isPublishing ? <SpinnerGap className="h-3.5 w-3.5 animate-spin" /> : <Globe className="h-3.5 w-3.5" />}
                  <span>{selectedEpk.website?.published ? "Unpublish site" : "Publish as live site"}</span>
                </button>

                {selectedEpk.kit
                  ? EPK_VIEWS.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handlePrintPdf(v.id)}
                        className="flex items-center gap-1.5 rounded-ap border border-line bg-muted/60 px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
                      >
                        <DownloadSimple className="h-3.5 w-3.5" />
                        <span>Download PDF · {v.label}</span>
                      </button>
                    ))
                  : <button
                      type="button"
                      onClick={() => handlePrintPdf()}
                      className="flex items-center gap-1.5 rounded-ap border border-line bg-muted/60 px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
                    >
                      <DownloadSimple className="h-3.5 w-3.5" />
                      <span>Download PDF</span>
                    </button>}

                {selectedEpk.briefMarkdown && <button
                  type="button"
                  onClick={handleDownloadBrief}
                  className="flex items-center gap-1.5 rounded-ap border border-line bg-muted/60 px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  <DownloadSimple className="h-3.5 w-3.5" />
                  <span>Brief (.md)</span>
                </button>}

                {selectedEpk.discographyCsv && selectedEpk.discography.length > 0 && <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="flex items-center gap-1.5 rounded-ap border border-line bg-muted/60 px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  <DownloadSimple className="h-3.5 w-3.5" />
                  <span>Discography CSV</span>
                </button>}

                {selectedEpk.website?.published && (
                  <a
                    href={`/sites/${selectedEpk.website.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 rounded-ap bg-brand px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-deep"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span>Live at artispreneur.com/sites/{selectedEpk.website.slug}</span>
                  </a>
                )}

                {publishError && <span className="text-xs font-semibold text-red-600">{publishError}</span>}
              </div>}
            </div>

            {!isOldEpk(selectedEpk) && <>
            {selectedEpk.qa?.readiness && (
              <div className="rounded-ap border border-line bg-card p-4 text-sm shadow-ap">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-ink">
                    Readiness: {selectedEpk.qa.readiness.score}/100 · {selectedEpk.qa.readiness.tier}
                  </p>
                  <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                    Stage {selectedEpk.qa.readiness.stage}{selectedEpk.qa.readiness.stage === "0" ? " · foundation incomplete" : selectedEpk.qa.readiness.stage === "1" ? " · whole kit" : selectedEpk.qa.readiness.stage === "100" ? " · ready for this audience" : " · multiplying"}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full bg-brand" style={{ width: `${selectedEpk.qa.readiness.score}%` }} />
                </div>
                {selectedEpk.qa.readiness.nextActions.length > 0 && (
                  <ol className="mt-3 list-decimal space-y-1 pl-5 text-ink-soft">
                    {selectedEpk.qa.readiness.nextActions.map((a) => <li key={a}>{a}</li>)}
                  </ol>
                )}
              </div>
            )}
            {selectedEpk.qa && (selectedEpk.qa.errors.length + selectedEpk.qa.warnings.length + selectedEpk.qa.assumptions.length) > 0 && (
              <div className={`rounded-ap border p-4 text-sm ${selectedEpk.qa.passed ? "border-amber-500/60 bg-amber-500/5" : "border-red-500 bg-red-500/5"}`}>
                <p className="font-bold text-ink">{selectedEpk.qa.passed && selectedEpk.qa.readiness?.stage !== "0" ? "Saved draft. Review the checks below before sharing:" : "Fix before sharing:"}</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
                  {[...selectedEpk.qa.errors, ...selectedEpk.qa.warnings, ...selectedEpk.qa.assumptions].map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
            )}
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
                  <span className="text-ink-faint">Private preview · export HTML before sharing</span>
                </div>
                <iframe
                  srcDoc={selectedEpk.htmlOutput}
                  title="EPK Live Preview"
                  className="h-[680px] w-full border-0 bg-zinc-950"
                  sandbox="allow-scripts"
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
                  <span className="text-xs font-semibold text-ink-soft">Your details (structured inputs)</span>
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
            </>}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-ap border border-dashed border-line p-12 text-center">
            <p className="text-sm text-ink-soft">{storageError ? "Your EPKs cannot be loaded right now. Nothing has been confirmed empty." : "No EPK saved to this account yet. Create one to preview and export it."}</p>
          </div>
        )}
      </div>}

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
                      placeholder="Your artist or stage name"
                      value={formInputs.artistName}
                      onChange={(e) => setFormInputs({ ...formInputs, artistName: e.target.value })}
                      className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink">Legal Name (if different)</label>
                    <input
                      type="text"
                      placeholder="e.g. Jason Rivers"
                      value={formInputs.legalName || ""}
                      onChange={(e) => setFormInputs({ ...formInputs, legalName: e.target.value })}
                      className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink">Current City</label>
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

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink">YouTube Link</label>
                      <input
                        type="url"
                        placeholder="https://youtube.com/@..."
                        value={formInputs.youtubeLink || ""}
                        onChange={(e) => setFormInputs({ ...formInputs, youtubeLink: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink">SoundCloud Link</label>
                      <input
                        type="url"
                        placeholder="https://soundcloud.com/..."
                        value={formInputs.soundcloudLink || ""}
                        onChange={(e) => setFormInputs({ ...formInputs, soundcloudLink: e.target.value })}
                        className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink">Press Photo Link (https)</label>
                    <input
                      type="url"
                      placeholder="https://… link to a high-res photo"
                      value={formInputs.heroImageUrl || ""}
                      onChange={(e) => setFormInputs({ ...formInputs, heroImageUrl: e.target.value })}
                      className="mt-1 w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                    />
                  </div>

                  <fieldset className="rounded border border-line p-3">
                    <legend className="px-1 text-xs font-semibold text-ink">Latest Release (optional)</legend>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        placeholder="Title"
                        value={latestRelease.title}
                        onChange={(e) => setLatestRelease({ ...latestRelease, title: e.target.value })}
                        className="w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={latestRelease.type}
                          onChange={(e) => setLatestRelease({ ...latestRelease, type: e.target.value })}
                          className="w-full rounded border border-line bg-muted/40 px-2 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                        >
                          {["Single", "EP", "Album", "Mixtape"].map((t) => <option key={t}>{t}</option>)}
                        </select>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="Year"
                          value={latestRelease.year}
                          onChange={(e) => setLatestRelease({ ...latestRelease, year: e.target.value })}
                          className="w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                        />
                      </div>
                      <input
                        type="url"
                        placeholder="Listen link (https)"
                        value={latestRelease.url}
                        onChange={(e) => setLatestRelease({ ...latestRelease, url: e.target.value })}
                        className="w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                      <input
                        type="url"
                        placeholder="Cover art link (https)"
                        value={latestRelease.coverUrl}
                        onChange={(e) => setLatestRelease({ ...latestRelease, coverUrl: e.target.value })}
                        className="w-full rounded border border-line bg-muted/40 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                      />
                    </div>
                  </fieldset>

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
                      placeholder="Leave blank and Artie writes the bios from your answers (facts only)..."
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

                  <div className="overflow-hidden rounded-ap border border-line">
                    <div className="flex items-center justify-between border-b border-line bg-muted/60 px-3 py-2 text-[11px] text-ink-soft">
                      <span>Live preview · built from your answers</span>
                    </div>
                    {previewHtml ? (
                      <iframe srcDoc={previewHtml} title="EPK template preview" sandbox="allow-scripts" className="h-[420px] w-full border-0 bg-zinc-950" />
                    ) : (
                      <div className="flex h-[420px] items-center justify-center px-6 text-center text-xs text-ink-soft">
                        {formInputs.artistName.trim() ? "Rendering preview…" : "Add your artist name in step 1 and your preview appears here."}
                      </div>
                    )}
                  </div>

                  <div className="rounded-ap border border-brand/20 bg-brand/5 p-4 text-xs text-ink-soft">
                    <span className="font-semibold text-brand">Pipeline Execution:</span> When you click &quot;Generate EPK&quot;, Artie compiles your details, builds your discography, writes short, standard and long bios from your answers, runs quality checks, and outputs standalone HTML and print-ready PDFs. One-Sheet uses a compact single-page layout; other templates can span several pages. Nothing is invented — only what you entered appears.
                  </div>
                </div>
              )}

              {buildError && <p role="alert" className="rounded border border-red-500 p-2 text-xs text-red-600">{buildError}</p>}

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
                    key="next-step"
                    onClick={(event) => { event.preventDefault(); setWizardStep((s) => s + 1); }}
                    className="rounded bg-brand px-5 py-2.5 text-xs font-semibold text-white shadow-ap hover:bg-brand-deep"
                  >
                    Next Step →
                  </button>
                ) : (
                  <button
                    key="generate-epk"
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
