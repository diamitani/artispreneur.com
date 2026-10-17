"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  DownloadSimple,
  UploadSimple,
  CheckCircle,
  Copy,
  FileCode,
  FolderSimple,
  Cpu,
  X,
  SpinnerGap,
  Sparkle,
} from "@phosphor-icons/react";
import { DESKS, DESK_KINDS, type DeskKind } from "@/lib/desks/config";
import { cn } from "@/lib/utils";
import { MARKETPLACE_SKILL_COUNT } from "@/lib/products";

interface AgentPortabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentDeskId?: string;
  currentDeskName?: string;
  currentDeskKind?: string;
}

export function AgentPortabilityModal({
  isOpen,
  onClose,
  currentDeskId,
  currentDeskName = "Home Base Agent",
  currentDeskKind = "main",
}: AgentPortabilityModalProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"export" | "import">("export");
  const [selectedDeskId, setSelectedDeskId] = useState<string>(currentDeskId || currentDeskKind);
  const [exportFormat, setExportFormat] = useState<"json" | "zip">("json");
  const [downloading, setDownloading] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  // Import state
  const [dragActive, setDragActive] = useState(false);
  const [fileToImport, setFileToImport] = useState<{ name: string; content: string } | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: boolean;
    deskId?: string;
    url?: string;
    message?: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const url = `/api/agent/export?deskId=${encodeURIComponent(selectedDeskId)}&format=${exportFormat}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `artispreneur-agent-${selectedDeskId}.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err: any) {
      alert(err?.message || "Could not download agent package.");
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadAllSkills = async () => {
    setDownloading(true);
    try {
      const res = await fetch("/api/skills/export-all");
      if (res.status === 402) {
        const data = await res.json().catch(() => ({}));
        if (typeof data?.buy === "string" && data.buy.startsWith("/")) { window.location.assign(data.buy); return; }
      }
      if (!res.ok) throw new Error("Skills export failed");
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = "artispreneur-skill-catalog.zip";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err: any) {
      alert(err?.message || "Could not download skills.");
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      const res = await fetch(`/api/agent/export?deskId=${encodeURIComponent(selectedDeskId)}&format=json`);
      const data = await res.json();
      if (data?.agent?.systemPrompt) {
        await navigator.clipboard.writeText(data.agent.systemPrompt);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      }
    } catch {
      /* clipboard error */
    }
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setFileToImport({ name: file.name, content });
      setImportResult(null);
    };
    reader.readAsText(file);
  };

  const handleImportSubmit = async () => {
    if (!fileToImport) return;
    setImporting(true);
    setImportResult(null);

    try {
      const res = await fetch("/api/agent/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fileToImport.content),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to import agent.");
      }

      setImportResult({
        success: true,
        deskId: data.deskId,
        url: data.url,
        message: data.message || "Agent installed successfully.",
      });
    } catch (err: any) {
      setImportResult({
        success: false,
        message: err?.message || "Import failed.",
      });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-line bg-card shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-6 py-4 bg-muted/30">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <Cpu className="h-5 w-5" weight="duotone" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Agent Portability & Skills</h2>
              <p className="text-xs text-ink-soft">
                Download your agents for Claude, Cursor, or Open-Interpreter — or upload new skills
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-ink-faint hover:bg-muted hover:text-ink transition"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-line bg-muted/10 px-6 pt-2">
          <button
            type="button"
            onClick={() => setActiveTab("export")}
            className={cn(
              "flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition",
              activeTab === "export"
                ? "border-brand text-brand"
                : "border-transparent text-ink-soft hover:text-ink"
            )}
          >
            <DownloadSimple className="h-4 w-4" weight="bold" />
            Download / Export
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("import")}
            className={cn(
              "flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition",
              activeTab === "import"
                ? "border-brand text-brand"
                : "border-transparent text-ink-soft hover:text-ink"
            )}
          >
            <UploadSimple className="h-4 w-4" weight="bold" />
            Upload / Import
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === "export" ? (
            <div className="space-y-6">
              {/* Desk Selection */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-2">
                  Select Team / Agent
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {DESK_KINDS.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSelectedDeskId(k)}
                      className={cn(
                        "flex flex-col items-start p-3 rounded-xl border text-left transition text-xs",
                        selectedDeskId === k
                          ? "border-brand bg-brand/5 text-ink ring-1 ring-brand"
                          : "border-line bg-card hover:border-ink/20 text-ink-soft hover:text-ink"
                      )}
                    >
                      <span className="font-bold text-sm text-ink">{DESKS[k].name}</span>
                      <span className="text-[11px] text-ink-faint line-clamp-1">{DESKS[k].tagline}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Format selection */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-soft mb-2">
                  Package Format
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setExportFormat("json")}
                    className={cn(
                      "flex items-center gap-3 p-3.5 rounded-xl border text-left transition",
                      exportFormat === "json"
                        ? "border-brand bg-brand/5 text-ink ring-1 ring-brand"
                        : "border-line bg-card hover:border-ink/20 text-ink-soft"
                    )}
                  >
                    <FileCode className="h-6 w-6 text-brand" />
                    <div>
                      <div className="text-sm font-bold text-ink">Universal JSON</div>
                      <div className="text-xs text-ink-faint">Open-Interpreter, API, Cursor</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExportFormat("zip")}
                    className={cn(
                      "flex items-center gap-3 p-3.5 rounded-xl border text-left transition",
                      exportFormat === "zip"
                        ? "border-brand bg-brand/5 text-ink ring-1 ring-brand"
                        : "border-line bg-card hover:border-ink/20 text-ink-soft"
                    )}
                  >
                    <FolderSimple className="h-6 w-6 text-brand" />
                    <div>
                      <div className="text-sm font-bold text-ink">Full ZIP Package</div>
                      <div className="text-xs text-ink-faint">Includes SKILL.md playbooks</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownload}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-ap bg-brand px-5 py-3 text-sm font-semibold text-white shadow-ap hover:bg-brand-deep transition disabled:opacity-50"
                >
                  {downloading ? (
                    <SpinnerGap className="h-4 w-4 animate-spin" />
                  ) : (
                    <DownloadSimple className="h-4 w-4" weight="bold" />
                  )}
                  Download Agent Package ({exportFormat.toUpperCase()})
                </button>

                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="inline-flex items-center gap-2 rounded-ap border border-line bg-card px-4 py-3 text-sm font-semibold text-ink hover:border-ink/30 transition shadow-sm"
                >
                  {copySuccess ? (
                    <CheckCircle className="h-4 w-4 text-emerald-600" weight="bold" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copySuccess ? "Copied Prompt!" : "Copy Prompt"}
                </button>
              </div>

              {/* Secondary Download: every skill */}
              <div className="rounded-xl border border-line bg-muted/20 p-4 flex items-center justify-between gap-4">
                <div className="text-xs">
                  <p className="font-bold text-ink">Everything: {MARKETPLACE_SKILL_COUNT} skills + prompts</p>
                  <p className="text-ink-soft">Every skill and prompt, plus setup for ChatGPT, Claude, Cursor and more.</p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadAllSkills}
                  className="rounded-lg border border-line bg-card px-3.5 py-2 text-xs font-semibold text-ink hover:border-ink/30 transition shadow-sm whitespace-nowrap"
                >
                  Download All (.zip)
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Drag and Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleFileDrop}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed transition cursor-pointer text-center",
                  dragActive
                    ? "border-brand bg-brand/5"
                    : "border-line bg-muted/10 hover:border-ink/30 hover:bg-muted/20"
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.md"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      processFile(e.target.files[0]);
                    }
                  }}
                />
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-card border border-line shadow-sm text-brand mb-3">
                  <UploadSimple className="h-6 w-6" weight="bold" />
                </span>
                <p className="text-sm font-bold text-ink">
                  {fileToImport ? fileToImport.name : "Click or drop an Agent or Skill file here"}
                </p>
                <p className="text-xs text-ink-soft mt-1">
                  Supports Artispreneur Agent JSON (`.json`) or standard portable `SKILL.md`
                </p>
              </div>

              {/* Parsed Preview */}
              {fileToImport && (
                <div className="rounded-xl border border-line bg-card p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-brand">Ready to Install</span>
                    <button
                      type="button"
                      onClick={() => {
                        setFileToImport(null);
                        setImportResult(null);
                      }}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                  <p className="text-xs text-ink-soft">
                    File: <b className="text-ink">{fileToImport.name}</b> ({Math.round(fileToImport.content.length / 1024)} KB)
                  </p>

                  <button
                    type="button"
                    disabled={importing}
                    onClick={handleImportSubmit}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-ap bg-brand px-5 py-3 text-sm font-semibold text-white shadow-ap hover:bg-brand-deep transition disabled:opacity-50"
                  >
                    {importing ? (
                      <SpinnerGap className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkle className="h-4 w-4" weight="fill" />
                    )}
                    Install to Workspace
                  </button>
                </div>
              )}

              {/* Result Message */}
              {importResult && (
                <div
                  className={cn(
                    "rounded-xl p-4 text-sm flex items-start gap-3",
                    importResult.success ? "bg-emerald-50 text-emerald-900 border border-emerald-200" : "bg-red-50 text-red-900 border border-red-200"
                  )}
                >
                  {importResult.success ? (
                    <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" weight="fill" />
                  ) : (
                    <X className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <p className="font-semibold">{importResult.message}</p>
                    {importResult.url && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          router.push(importResult.url!);
                        }}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Open New Team →
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
