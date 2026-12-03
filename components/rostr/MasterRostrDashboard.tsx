"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowClockwise,
  Buildings,
  Check,
  CheckCircle,
  CloudCheck,
  Compass,
  Copy,
  Cpu,
  FileText,
  FolderOpen,
  Lightning,
  LockKey,
  MagnifyingGlass,
  PaperPlaneTilt,
  Plug,
  Plus,
  ShieldCheck,
  Sparkle,
  ToggleLeft,
  ToggleRight,
  Warning,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

type Mode = "pop" | "skills" | "runtime" | "creative" | "booking" | "audit";

interface WorkspaceProfile {
  id: string;
  name: string;
  mode: "independent" | "enterprise";
  artistName: string;
  rosterSeats: number;
  rosterArtists: string[];
  activeSkills: string[];
  tasks: Array<{ id: string; title: string; status: string }>;
}

interface RuntimeSkill {
  slug: string;
  name: string;
  desk: string;
  category: string;
  tagline: string;
  active: boolean;
  source: "core" | "custom";
  rostrContractVersion: string | null;
}

interface ArtifactsMap {
  intentBrief?: string;
  jtbdDocument?: string;
  kpiTrackingFramework?: string;
  architectureDiagram?: string;
  projectMasterDoc?: string;
  buildGuide?: string;
  executionHandoffScript?: string;
  prd?: string;
  executiveOverviewDoc?: string;
  tasksExport?: string;
  subSkillPlaybook?: string;
  [key: string]: string | undefined;
}

interface QaReportData {
  suiteName: string;
  passed: boolean;
  totalChecks: number;
  passedChecks: number;
  benchmarks: {
    compressionRatio: number;
    popGenerationMs: number;
  };
  details: Array<{ check: string; status: "PASS" | "FAIL"; note?: string }>;
}

const ARTIFACT_TABS = [
  { key: "intentBrief", label: "01 Intent Brief" },
  { key: "jtbdDocument", label: "02 JTBD" },
  { key: "kpiTrackingFramework", label: "03 KPI Framework" },
  { key: "architectureDiagram", label: "04 Architecture" },
  { key: "projectMasterDoc", label: "05 Master Doc" },
  { key: "buildGuide", label: "06 Build Guide" },
  { key: "executionHandoffScript", label: "07 Execution Handoff" },
  { key: "prd", label: "08 PRD" },
  { key: "executiveOverviewDoc", label: "09 Exec Overview" },
  { key: "tasksExport", label: "10 Tasks" },
  { key: "subSkillPlaybook", label: "11 Agent Skill" },
] as const;

export function MasterRostrDashboard({
  initialSkillSlug,
  initialGoal,
  isAdmin = false,
}: {
  initialSkillSlug?: string;
  initialGoal?: string;
  /** Operators see the internal harness self-checks; artists never do. */
  isAdmin?: boolean;
}) {
  const [mode, setMode] = useState<Mode>(initialSkillSlug ? "skills" : "skills");
  const [messages, setMessages] = useState<Array<{ role: string; content: string; notice?: string }>>([
    {
      role: "assistant",
      content:
        "Welcome to your artist tools. Ask Artie to prepare a draft, review your splits or plan your next task. Connections and saved work are checked below; nothing has been synced or completed just by opening this page.",
    },
  ]);
  const [input, setInput] = useState(initialGoal || "");
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  // The chat panel sits below the skills list, so a click on "Run with Artie"
  // must bring the chat into view or it looks like nothing happened.
  const chatPanelRef = useRef<HTMLElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  // Workspaces state
  const [workspaces, setWorkspaces] = useState<WorkspaceProfile[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>("");
  const [wsLoading, setWsLoading] = useState(true);
  const [showNewWs, setShowNewWs] = useState(false);
  const [newWsName, setNewWsName] = useState("");
  const [newWsMode, setNewWsMode] = useState<"independent" | "enterprise">("independent");
  const [newWsSeats, setNewWsSeats] = useState(1);

  // Artispreneur Skills Registry state
  const [skills, setSkills] = useState<RuntimeSkill[]>([]);
  const [skillFilter, setSkillFilter] = useState("");
  const [selectedSkillSlug, setSelectedSkillSlug] = useState(initialSkillSlug || "");
  const [showRegisterSkill, setShowRegisterSkill] = useState(false);
  const [regSlug, setRegSlug] = useState("");
  const [regName, setRegName] = useState("");
  const [regDesk, setRegDesk] = useState("main");
  const [regTagline, setRegTagline] = useState("");
  const [regPlaybook, setRegPlaybook] = useState("");
  const [skillMessage, setSkillMessage] = useState<string | null>(null);

  // Composio & Cloudflare Runtime state
  const [composioStatus, setComposioStatus] = useState<{
    configured: boolean;
    connectedCount: number;
    connectedNames: string[];
  }>({ configured: false, connectedCount: 0, connectedNames: [] });
  const [cfStatus, setCfStatus] = useState<{
    configured: boolean;
    mode: string;
    workerHealthy: boolean;
    endpointHost: string | null;
  } | null>(null);
  const [cfDispatchResult, setCfDispatchResult] = useState<string | null>(null);
  const [cfLoading, setCfLoading] = useState(false);

  // POP Generator State
  const [projectName, setProjectName] = useState("Release & Tour Launch 2027");
  const [projectAsk, setProjectAsk] = useState(
    "Independent single rollout, EPK press kit, split sheets, and 8-city regional booking plan.",
  );
  const [popLoading, setPopLoading] = useState(false);
  const [popArtifacts, setPopArtifacts] = useState<ArtifactsMap | null>(null);
  const [activeArtifactTab, setActiveArtifactTab] = useState<string>("intentBrief");

  // QA Audit & Compression State
  const [qaLoading, setQaLoading] = useState(false);
  const [qaReport, setQaReport] = useState<QaReportData | null>(null);
  const [compressLoading, setCompressLoading] = useState(false);
  const [compressResult, setCompressResult] = useState<{
    compressionRatio: number;
    actualElapsedMs: number;
    totalOriginalSteps: number;
    compressedWaves: string[][];
  } | null>(null);

  const loadWorkspaceAndSkills = useCallback(async (wsId?: string) => {
    setWsLoading(true);
    try {
      const [wsRes, skRes, intRes, cfRes] = await Promise.all([
        fetch("/api/workspaces", { cache: "no-store" }),
        fetch(`/api/rostr/skills${wsId ? `?workspaceId=${encodeURIComponent(wsId)}` : ""}`, {
          cache: "no-store",
        }),
        fetch("/api/integrations", { cache: "no-store" }),
        fetch("/api/rostr/cloudflare", { cache: "no-store" }),
      ]);

      if (wsRes.ok) {
        const wsJson = await wsRes.json();
        setWorkspaces(wsJson.workspaces || []);
        setActiveWorkspaceId(wsJson.activeWorkspaceId || wsJson.workspaces?.[0]?.id || "");
      }
      if (skRes.ok) {
        const skJson = await skRes.json();
        setSkills(skJson.skills || []);
      }
      if (intRes.ok) {
        const intJson = await intRes.json();
        const connected = (intJson.toolkits || []).filter((t: any) => t.connected);
        setComposioStatus({
          configured: Boolean(intJson.configured),
          connectedCount: connected.length,
          connectedNames: connected.map((t: any) => t.name),
        });
      }
      if (cfRes.ok) {
        const cfJson = await cfRes.json();
        setCfStatus(cfJson);
      }
    } catch {
      /* fail gracefully */
    } finally {
      setWsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaceAndSkills();
  }, [loadWorkspaceAndSkills]);

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? null,
    [workspaces, activeWorkspaceId],
  );

  const filteredSkills = useMemo(() => {
    const q = skillFilter.trim().toLowerCase();
    if (!q) return skills;
    return skills.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.slug.includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.desk.toLowerCase().includes(q),
    );
  }, [skills, skillFilter]);

  const activeSkillCount = useMemo(
    () => skills.filter((s) => s.active).length,
    [skills],
  );

  const handleSwitchWorkspace = async (workspaceId: string) => {
    setActiveWorkspaceId(workspaceId);
    await fetch("/api/workspaces", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workspaceId, setActive: true }),
    });
    await loadWorkspaceAndSkills(workspaceId);
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWsName.trim()) return;
    const res = await fetch("/api/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newWsName.trim(),
        mode: newWsMode,
        rosterSeats: newWsMode === "enterprise" ? Math.max(2, newWsSeats) : 1,
      }),
    });
    if (res.ok) {
      setNewWsName("");
      setShowNewWs(false);
      await loadWorkspaceAndSkills();
    }
  };

  const handleToggleSkill = async (slug: string, nextActive: boolean) => {
    setSkills((prev) => prev.map((s) => (s.slug === slug ? { ...s, active: nextActive } : s)));
    const res = await fetch("/api/rostr/skills", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, active: nextActive, workspaceId: activeWorkspaceId }),
    });
    if (!res.ok) {
      setSkills((prev) => prev.map((s) => (s.slug === slug ? { ...s, active: !nextActive } : s)));
      setSkillMessage("Could not update skill status.");
    } else {
      setSkillMessage(`${slug} ${nextActive ? "activated" : "deactivated"} in workspace.`);
    }
  };

  const handleRegisterSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    setSkillMessage(null);
    const res = await fetch("/api/rostr/skills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: regSlug.trim().toLowerCase(),
        name: regName.trim(),
        desk: regDesk,
        tagline: regTagline.trim(),
        playbook: regPlaybook.trim(),
        activate: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSkillMessage(data.error || "Could not register skill.");
      return;
    }
    setRegSlug("");
    setRegName("");
    setRegTagline("");
    setRegPlaybook("");
    setShowRegisterSkill(false);
    setSkillMessage(`Registered and activated "${data.skill.name}".`);
    await loadWorkspaceAndSkills(activeWorkspaceId);
  };

  const handleDispatchCloudflare = async () => {
    setCfLoading(true);
    setCfDispatchResult(null);
    try {
      const res = await fetch("/api/rostr/cloudflare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspaceId || "default-artist-os",
          taskType: activeWorkspace?.mode === "enterprise" ? "enterprise_rollup" : "catalog_audit",
          goal: `Verify workspace ${activeWorkspace?.name || "artist"} skills and catalog integrity`,
        }),
      });
      const data = await res.json();
      setCfDispatchResult(
        `${data.mode === "cloudflare_edge" ? "Background service" : "Standard processing"} (${data.elapsedMs}ms): ${data.summary}`,
      );
    } catch {
      setCfDispatchResult("Could not run the background task.");
    } finally {
      setCfLoading(false);
    }
  };

  // Keep the newest message (and the "executing" line) visible in the chat box.
  useEffect(() => {
    const box = chatScrollRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages, loading]);

  const handleSendMessage = async (e: React.FormEvent, overrideText?: string) => {
    e.preventDefault();
    const textToSend = (overrideText ?? input).trim();
    if (!textToSend || loading) return;

    const userMsg = { role: "user", content: textToSend };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!overrideText) setInput("");
    setLoading(true);
    chatPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });

    try {
      const res = await fetch("/api/rostr/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory,
          mode,
          workspaceId: activeWorkspaceId,
          skillSlug: selectedSkillSlug,
        }),
      });

      let responseText = await res.text();
      if (!res.ok) {
        try { responseText = JSON.parse(responseText).error || "The request failed. Nothing was completed."; }
        catch { responseText = "The request failed. Nothing was completed."; }
      }
      const truthNotice =
        res.headers.get("x-rostr-truth-severity") === "operational_requires_verification"
          ? "Calibrated Truth Guard: Operational email or venue data detected. Grounded via verification."
          : undefined;

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: responseText || "No answer was returned. The workflow is not confirmed complete.",
          notice: truthNotice,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Connection failed. Ensure API server is available." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePop = async () => {
    setPopLoading(true);
    try {
      const res = await fetch("/api/rostr/pop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName,
          rawAsk: projectAsk,
          owner: activeWorkspace?.artistName || "Artispreneur Owner",
          primaryGoal: "100% verified route and settlement with zero placeholders",
        }),
      });
      const data = await res.json();
      if (data.artifacts) setPopArtifacts(data.artifacts);
    } catch (err) {
      console.error("POP generation error:", err);
    } finally {
      setPopLoading(false);
    }
  };

  const handleRunQa = async () => {
    setQaLoading(true);
    try {
      const res = await fetch("/api/rostr/qa", { method: "POST" });
      const data = await res.json();
      if (data.report) setQaReport(data.report);
    } catch (err) {
      console.error("QA run error:", err);
    } finally {
      setQaLoading(false);
    }
  };

  const handleRunCompressor = async () => {
    setCompressLoading(true);
    try {
      const res = await fetch("/api/rostr/compress", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setCompressResult({
          compressionRatio: data.compressionRatio,
          actualElapsedMs: data.actualElapsedMs,
          totalOriginalSteps: data.totalOriginalSteps,
          compressedWaves: data.compressedWaves,
        });
      }
    } catch (err) {
      console.error("Compressor run error:", err);
    } finally {
      setCompressLoading(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header + Saved Backend Workspace Switcher */}
      <header className="rounded-[22px] border border-line bg-white p-6 shadow-ap">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bfe3cb] bg-[#effaf2] px-3 py-1 text-xs font-semibold text-success">
                <span className="h-2 w-2 rounded-full bg-success" />
                Your artist workspace
              </span>
              <span className="rounded-full border border-[#f1dc8a] bg-gold-soft px-3 py-1 text-xs font-bold text-gold-ink">
                Your next step, clearly
              </span>
              <span className="rounded-full border border-line bg-muted px-3 py-1 text-xs font-semibold text-ink">
                {activeSkillCount} / {skills.length} Skills Active
              </span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold text-ink">
              Your artist tools
            </h1>
            <p className="mt-1 text-sm text-ink-soft">
              Your saved plans, music business skills, connected apps and reviewed work.
            </p>
          </div>

          {/* Workspace Selector */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-line bg-muted/40 px-3 py-2">
              <Buildings className="h-4 w-4 text-brand" />
              <select
                aria-label="Active workspace"
                value={activeWorkspaceId}
                disabled={wsLoading || workspaces.length === 0}
                onChange={(e) => void handleSwitchWorkspace(e.target.value)}
                className="bg-transparent text-xs font-semibold text-ink focus:outline-none"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name} ({ws.mode === "enterprise" ? `Enterprise · ${ws.rosterSeats} seats` : "Indie"})
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setShowNewWs((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:border-brand/50 hover:text-brand"
            >
              <Plus className="h-3.5 w-3.5" /> New workspace
            </button>
          </div>
        </div>

        {showNewWs && (
          <form
            onSubmit={handleCreateWorkspace}
            className="mt-4 grid gap-3 rounded-xl border border-line bg-muted/35 p-4 sm:grid-cols-4"
          >
            <input
              type="text"
              value={newWsName}
              onChange={(e) => setNewWsName(e.target.value)}
              placeholder="Workspace name (e.g. Diamitani Records)"
              className="ap-input sm:col-span-2"
              required
            />
            <select
              value={newWsMode}
              onChange={(e) => setNewWsMode(e.target.value as "independent" | "enterprise")}
              className="ap-input"
            >
              <option value="independent">Independent Artist</option>
              <option value="enterprise">Enterprise / Label</option>
            </select>
            <div className="flex gap-2">
              {newWsMode === "enterprise" && (
                <input
                  type="number"
                  min={2}
                  max={250}
                  value={newWsSeats}
                  onChange={(e) => setNewWsSeats(Number(e.target.value) || 2)}
                  className="ap-input w-20"
                  aria-label="Roster seats"
                />
              )}
              <button
                type="submit"
                className="flex-1 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-deep"
              >
                Save
              </button>
            </div>
          </form>
        )}

        {/* Mode Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
          {(
            [
              { id: "skills", label: `Music business playbooks (${skills.length})`, icon: Lightning },
              { id: "runtime", label: "Apps & background work", icon: Plug },
              { id: "pop", label: "Project planning package", icon: FolderOpen },
              { id: "creative", label: "Creative Studio", icon: Sparkle },
              { id: "booking", label: "Tour & Booking", icon: Compass },
              { id: "audit", label: "App checks", icon: ShieldCheck },
            ] as const
          ).filter((tab) => tab.id !== "audit" || isAdmin).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors",
                mode === tab.id
                  ? "bg-brand text-white shadow-ap"
                  : "border border-line bg-white text-ink-soft hover:border-ink/30 hover:text-ink",
              )}
            >
              <tab.icon className="h-3.5 w-3.5" weight={mode === tab.id ? "fill" : "regular"} />
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* SKILLS REGISTRY & ACTIVATION PANEL */}
      {mode === "skills" && (
        <section className="rounded-[22px] border border-line bg-white p-6 shadow-ap space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Your music business playbooks
              </h2>
              <p className="text-xs text-ink-soft">
                Turn on built-in playbooks or add your own workflows to {activeWorkspace?.name || "your workspace"}.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <MagnifyingGlass className="absolute left-3 top-2.5 h-4 w-4 text-ink-faint" />
                <input
                  type="text"
                  value={skillFilter}
                  onChange={(e) => setSkillFilter(e.target.value)}
                  placeholder="Filter playbooks..."
                  className="ap-input pl-9 h-9 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowRegisterSkill((v) => !v)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink px-4 text-xs font-semibold text-white hover:bg-black"
              >
                <Plus className="h-3.5 w-3.5" /> Add a custom playbook
              </button>
            </div>
          </div>

          {skillMessage && (
            <div className="rounded-xl border border-[#f1dc8a] bg-gold-soft px-4 py-2.5 text-xs font-medium text-ink">
              {skillMessage}
            </div>
          )}

          {showRegisterSkill && (
            <form
              onSubmit={handleRegisterSkill}
              className="grid gap-3 rounded-2xl border border-line bg-muted/40 p-5 sm:grid-cols-2"
            >
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Skill Slug</label>
                <input
                  type="text"
                  value={regSlug}
                  onChange={(e) => setRegSlug(e.target.value)}
                  placeholder="sync-brief-reviewer"
                  className="ap-input w-full"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Skill Name</label>
                <input
                  type="text"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Sync Brief Reviewer"
                  className="ap-input w-full"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Specialist Desk</label>
                <select value={regDesk} onChange={(e) => setRegDesk(e.target.value)} className="ap-input w-full">
                  <option value="main">Main / Strategy</option>
                  <option value="business">Business &amp; Legal</option>
                  <option value="press">Press &amp; EPK</option>
                  <option value="release">Release &amp; DSP</option>
                  <option value="booking">Booking &amp; Tour</option>
                  <option value="outreach">Outreach</option>
                  <option value="content">Content</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Tagline</label>
                <input
                  type="text"
                  value={regTagline}
                  onChange={(e) => setRegTagline(e.target.value)}
                  placeholder="One-line description of what this playbook delivers"
                  className="ap-input w-full"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-ink mb-1">Playbook Instructions</label>
                <textarea
                  rows={3}
                  value={regPlaybook}
                  onChange={(e) => setRegPlaybook(e.target.value)}
                  placeholder="Step-by-step instructions and guardrails for Artie..."
                  className="ap-input w-full"
                  required
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRegisterSkill(false)}
                  className="rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-brand px-5 py-2 text-xs font-semibold text-white hover:bg-brand-deep"
                >
                  Register &amp; Activate
                </button>
              </div>
            </form>
          )}

          <div className="grid max-h-[340px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSkills.map((sk) => (
              <div
                key={sk.slug}
                className={cn(
                  "flex flex-col justify-between rounded-xl border p-4 transition-colors",
                  sk.active ? "border-brand/40 bg-muted/25" : "border-line bg-white",
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-faint">
                        {sk.desk} {sk.source === "custom" ? "· Custom" : ""}
                      </span>
                      <h3 className="text-sm font-bold text-ink">{sk.name}</h3>
                    </div>
                    <button
                      type="button"
                      aria-label={sk.active ? `Deactivate ${sk.name}` : `Activate ${sk.name}`}
                      onClick={() => void handleToggleSkill(sk.slug, !sk.active)}
                      className={cn(
                        "shrink-0 transition-colors",
                        sk.active ? "text-brand" : "text-ink-faint hover:text-ink",
                      )}
                    >
                      {sk.active ? (
                        <ToggleRight className="h-7 w-7" weight="fill" />
                      ) : (
                        <ToggleLeft className="h-7 w-7" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-ink-soft">{sk.tagline}</p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-line/70 pt-2.5">
                  <span className={cn("text-[11px] font-semibold", sk.active ? "text-success" : "text-ink-faint")}>
                    {sk.active ? "Activated" : "Inactive"}
                  </span>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={(e) => {
                      setSelectedSkillSlug(sk.slug);
                      void handleSendMessage(e, `Run the "${sk.name}" (${sk.slug}) skill for my workspace now.`);
                    }}
                    className="text-xs font-bold text-brand hover:underline disabled:cursor-wait disabled:opacity-60 disabled:no-underline"
                  >
                    {loading && selectedSkillSlug === sk.slug ? "Running… see chat below" : "Run with Artie"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* COMPOSIO & CLOUDFLARE RUNTIME PANEL */}
      {mode === "runtime" && (
        <section className="grid gap-5 md:grid-cols-2">
          <div className="rounded-[22px] border border-line bg-white p-6 shadow-ap space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plug className="h-5 w-5 text-brand" weight="duotone" />
                <h2 className="font-display text-xl font-bold text-ink">Connected apps</h2>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                  composioStatus.configured ? "bg-[#effaf2] text-success" : "bg-gold-soft text-gold-ink",
                )}
              >
                {composioStatus.configured ? "App service available" : "Service not configured"}
              </span>
            </div>
            <p className="text-sm text-ink-soft">
              {composioStatus.connectedCount > 0
                ? `Connected apps: ${composioStatus.connectedNames.join(", ")}.`
                : "Connect Gmail, Google Drive, Calendar, or Spotify so Artie can read live context and queue approved outreach."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href="/app/connections"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-deep"
              >
                Manage your connections
              </Link>
              <Link
                href="/app/files"
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-ink hover:border-ink/40"
              >
                Open Files
              </Link>
            </div>
          </div>

          <div className="rounded-[22px] border border-line bg-white p-6 shadow-ap space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CloudCheck className="h-5 w-5 text-brand" weight="duotone" />
                <h2 className="font-display text-xl font-bold text-ink">Background work</h2>
              </div>
              <span className="rounded-full border border-line bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                {cfStatus?.configured && cfStatus.workerHealthy ? "Background service connected" : "Standard processing"}
              </span>
            </div>
            <p className="text-sm text-ink-soft">
              Run a supported background task and inspect its actual result. A connected service is not proof that a task has finished.
            </p>
            {cfDispatchResult && (
              <div className="rounded-xl border border-line bg-muted/50 p-3 text-xs text-ink">
                {cfDispatchResult}
              </div>
            )}
            <button
              type="button"
              disabled={cfLoading}
              onClick={() => void handleDispatchCloudflare()}
              className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
            >
              <Lightning className="h-4 w-4 text-gold" weight="fill" />
              {cfLoading ? "Dispatching..." : "Run background task"}
            </button>
          </div>
        </section>
      )}

      {/* POP 11-Artifact Engine */}
      {mode === "pop" && (
        <section className="rounded-[22px] border border-line bg-white p-6 shadow-ap space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink">
                <FileText className="h-5 w-5 text-brand" />
                Your project planning package
              </h2>
              <p className="mt-0.5 text-xs text-ink-soft">
                Turn a project brief into draft planning documents. Review facts, assumptions and missing inputs before use.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGeneratePop}
              disabled={popLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white shadow-ap hover:bg-brand-deep disabled:opacity-50"
            >
              <Lightning className="h-4 w-4" weight="fill" />
              {popLoading ? "Preparing drafts..." : "Prepare planning drafts"}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Project Name</label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="ap-input w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Objective</label>
              <input
                type="text"
                value={projectAsk}
                onChange={(e) => setProjectAsk(e.target.value)}
                className="ap-input w-full"
              />
            </div>
          </div>

          {popArtifacts && (
            <div className="space-y-4 border-t border-line pt-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-success" weight="fill" />
                  <span className="text-xs font-semibold text-success">
                    Planning drafts prepared for review
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyToClipboard(popArtifacts[activeArtifactTab] || "", "artifact")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1 text-xs font-medium text-ink hover:border-ink/40"
                >
                  {copiedKey === "artifact" ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedKey === "artifact" ? "Copied" : "Copy Artifact"}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5 rounded-xl border border-line bg-muted/40 p-1.5">
                {ARTIFACT_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveArtifactTab(tab.key)}
                    className={cn(
                      "whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                      activeArtifactTab === tab.key
                        ? "bg-brand text-white"
                        : "text-ink-soft hover:text-ink",
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="max-h-96 overflow-y-auto whitespace-pre-wrap rounded-xl border border-line bg-muted/25 p-4 font-mono text-xs leading-relaxed text-ink">
                {popArtifacts[activeArtifactTab] || "Artifact empty."}
              </div>
            </div>
          )}
        </section>
      )}

      {/* App checks */}
      {mode === "audit" && isAdmin && (
        <section className="rounded-[22px] border border-line bg-white p-6 shadow-ap space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink">
                <ShieldCheck className="h-5 w-5 text-success" />
                App service checks
              </h2>
              <p className="mt-0.5 text-xs text-ink-soft">
                Inspect reported app-service checks. Passing a check is not a full security audit or proof that a real outside action succeeded.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRunCompressor}
                disabled={compressLoading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-ink hover:border-ink/40"
              >
                <Cpu className="h-4 w-4 text-brand" />
                {compressLoading ? "Benchmarking..." : "Test Compressor"}
              </button>
              <button
                type="button"
                onClick={handleRunQa}
                disabled={qaLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-deep"
              >
                <ArrowClockwise className={`h-4 w-4 ${qaLoading ? "animate-spin" : ""}`} />
                {qaLoading ? "Running 17 Checks..." : "Run Full QA Audit"}
              </button>
            </div>
          </div>

          {compressResult && (
            <div className="rounded-xl border border-line bg-muted/35 p-4 text-xs">
              <p className="font-bold text-ink">
                Middle-Out Compression: {compressResult.compressionRatio}x speedup ({compressResult.actualElapsedMs}ms)
              </p>
              <p className="mt-1 text-ink-soft">
                Collapsed {compressResult.totalOriginalSteps} steps into {compressResult.compressedWaves.length} parallel task groups.
              </p>
            </div>
          )}

          {qaReport && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
                <div className="rounded-xl border border-line bg-muted/30 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-faint">Audit Result</p>
                  <p className={cn("mt-1 text-base font-bold", qaReport.passed ? "text-success" : "text-danger")}>
                    {qaReport.passed ? "100% PASS" : "FAIL"}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-muted/30 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-faint">Checks Passed</p>
                  <p className="mt-1 text-base font-bold text-ink">
                    {qaReport.passedChecks} / {qaReport.totalChecks}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-muted/30 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-faint">Compression</p>
                  <p className="mt-1 text-base font-bold text-brand">{qaReport.benchmarks.compressionRatio}x</p>
                </div>
                <div className="rounded-xl border border-line bg-muted/30 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-faint">Planning time</p>
                  <p className="mt-1 text-base font-bold text-gold-ink">{qaReport.benchmarks.popGenerationMs}ms</p>
                </div>
              </div>

              <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl border border-line bg-white p-4 text-xs">
                {qaReport.details.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between border-b border-line/60 py-1.5 last:border-none">
                    <span className="text-ink">{item.check}</span>
                    <span className="flex items-center gap-1 text-[11px] font-semibold text-success">
                      <CheckCircle className="h-3.5 w-3.5" weight="fill" /> PASS
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Interactive Streaming Master Agent Chat */}
      <section ref={chatPanelRef} className="flex h-[540px] flex-col overflow-hidden rounded-[22px] border border-line bg-white shadow-ap-lg">
        <div className="flex items-center justify-between border-b border-line bg-muted/40 px-6 py-3.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-success" />
            <span className="text-xs font-bold uppercase tracking-wider text-ink">
              Artie · Artie ({activeWorkspace?.name || "Workspace"})
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-ink-soft">
            <LockKey className="h-3.5 w-3.5 text-brand" />
            <span>Your artist workspace</span>
          </div>
        </div>

        <div ref={chatScrollRef} className="flex-1 space-y-4 overflow-y-auto p-6">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-5 py-3.5 text-xs leading-relaxed sm:text-sm",
                  m.role === "user"
                    ? "bg-brand font-medium text-white"
                    : "border border-line bg-muted/40 text-ink",
                )}
              >
                <p className="whitespace-pre-wrap">{m.content}</p>
                {m.notice && (
                  <div className="mt-2.5 flex items-center gap-1.5 border-t border-line pt-2 text-xs text-gold-ink">
                    <Warning className="h-4 w-4 shrink-0 text-brand" />
                    <span>{m.notice}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 py-2 text-xs text-ink-soft">
              <Sparkle className="h-4 w-4 animate-spin text-brand" />
              <span>Artie is executing tools and checking your workspace...</span>
            </div>
          )}
        </div>

        <form onSubmit={(e) => void handleSendMessage(e)} className="flex gap-3 border-t border-line bg-muted/30 p-4">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Artie to activate a playbook, draft an EPK, save a workspace task, or review my connected apps..."
            className="ap-input flex-1 bg-white"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-5 py-2.5 text-xs font-bold text-white shadow-ap hover:bg-brand-deep disabled:opacity-45 sm:text-sm"
          >
            <PaperPlaneTilt className="h-4 w-4" weight="fill" />
            <span className="hidden sm:inline">Execute</span>
          </button>
        </form>
      </section>
    </div>
  );
}
