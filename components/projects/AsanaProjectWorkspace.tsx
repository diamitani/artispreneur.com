"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  Circle,
  Kanban,
  ListBullets,
  CalendarBlank,
  FileText,
  Sparkle,
  Plus,
  Trash,
  ArrowRight,
  Clock,
  User,
  Robot,
  DownloadSimple,
  Copy,
  Check,
  Funnel,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import {
  RoadmapTask,
  GeneratedAgentSetup,
} from "@/lib/agent/soul-builder";

const SETUP_STORAGE_KEY = "artispreneur.agent_setup.v1";
const TASKS_STORAGE_KEY = "artispreneur.workspace_tasks.v1";

type ActiveTab = "board" | "list" | "roadmap" | "business_plan" | "soul";

const STATUS_COLUMNS: { id: RoadmapTask["status"]; label: string; color: string }[] = [
  { id: "todo", label: "To Do", color: "border-ink-faint/30" },
  { id: "in_progress", label: "In Progress", color: "border-brand" },
  { id: "review", label: "In Review (Quality Gate)", color: "border-amber-500" },
  { id: "completed", label: "Completed", color: "border-emerald-500" },
];

export default function AsanaProjectWorkspace() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ActiveTab>("board");
  const [tasks, setTasks] = useState<RoadmapTask[]>([]);
  const [agentSetup, setAgentSetup] = useState<GeneratedAgentSetup | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isNewTaskOpen, setIsNewTaskOpen] = useState(false);
  const [copiedDoc, setCopiedDoc] = useState(false);

  // New task form state
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [newTaskCategory, setNewTaskCategory] = useState<RoadmapTask["category"]>("Catalogue & Assets");
  const [newTaskPhase, setNewTaskPhase] = useState<RoadmapTask["phase"]>("Phase 1: Foundation");
  const [newTaskPriority, setNewTaskPriority] = useState<RoadmapTask["priority"]>("medium");
  const [newTaskAssignee, setNewTaskAssignee] = useState<RoadmapTask["assignee"]>("Artist (You)");

  const [storageError, setStorageError] = useState("");
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [legacyDraft, setLegacyDraft] = useState<{ tasks: RoadmapTask[]; setup: GeneratedAgentSetup | null } | null>(null);
  const [userId, setUserId] = useState("");
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch("/api/projects/workspace", { cache: "no-store" });
        if (!res.ok) throw new Error((await res.json()).error || "Could not load projects");
        const data = await res.json();
        if (!mounted) return;
        setUserId(data.userId);
        setLoaded(true);
        setRevision(data.workspace.revision);
        setTasks(data.workspace.tasks);
        setAgentSetup(data.workspace.agent_setup);
        try {
          const rawSetup = localStorage.getItem(SETUP_STORAGE_KEY);
          const rawTasks = localStorage.getItem(TASKS_STORAGE_KEY);
          const setup = rawSetup ? JSON.parse(rawSetup) as GeneratedAgentSetup : null;
          const parsed = rawTasks ? JSON.parse(rawTasks) : setup?.tasks ?? [];
          const drafts = Array.isArray(parsed) ? parsed : [];
          if ((setup || drafts.length) && !localStorage.getItem(`artispreneur.project_import_decision.${data.userId}`)) {
            setLegacyDraft({ tasks: drafts, setup });
          }
        } catch { /* Corrupt legacy data stays untouched on this browser. */ }
      } catch (error) {
        if (mounted) setStorageError(error instanceof Error ? error.message : "Could not load projects");
      } finally { if (mounted) setLoading(false); }
    })();
    return () => { mounted = false; };
  }, []);

  const saveWorkspace = async (newTasks: RoadmapTask[], newSetup: GeneratedAgentSetup | null = agentSetup) => {
    setSaving(true);
    try {
      const res = await fetch("/api/projects/workspace", {
        method: "PUT", headers: { "content-type": "application/json" },
        body: JSON.stringify({ tasks: newTasks, agentSetup: newSetup, revision }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Could not save projects");
      const result = await res.json();
      setRevision(result.revision);
      setTasks(newTasks);
      setAgentSetup(newSetup);
      setStorageError("");
      return true;
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Could not save projects");
      return false;
    } finally { setSaving(false); }
  };

  const decideLegacyImport = async (importDraft: boolean) => {
    if (!userId || !legacyDraft) return;
    if (importDraft) {
      const merged = [...tasks, ...legacyDraft.tasks.filter((draft) => !tasks.some((t) => t.id === draft.id))];
      if (!await saveWorkspace(merged, agentSetup ?? legacyDraft.setup)) return;
    }
    localStorage.setItem(`artispreneur.project_import_decision.${userId}`, importDraft ? "imported" : "declined");
    setLegacyDraft(null);
  };

  const saveTasks = (newTasks: RoadmapTask[]) => { void saveWorkspace(newTasks); };

  const handleUpdateStatus = (taskId: string, newStatus: RoadmapTask["status"]) => {
    const updated = tasks.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t));
    saveTasks(updated);
  };

  const handleDeleteTask = (taskId: string) => {
    if (!window.confirm("Remove this task from your roadmap?")) return;
    const updated = tasks.filter((t) => t.id !== taskId);
    saveTasks(updated);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const created: RoadmapTask = {
      id: `task-${Date.now()}`,
      title: newTaskTitle.trim(),
      description: newTaskDesc.trim() || "Custom task created by artist",
      category: newTaskCategory,
      phase: newTaskPhase,
      status: "todo",
      priority: newTaskPriority,
      assignee: newTaskAssignee,
      dueDateOffsetDays: 14,
      starterPrompt: `Help me execute this music project task: "${newTaskTitle}". What are the exact steps and deliverable?`,
    };

    saveTasks([created, ...tasks]);
    setNewTaskTitle("");
    setNewTaskDesc("");
    setIsNewTaskOpen(false);
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesSearch =
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === "all" || t.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [tasks, searchQuery, selectedCategory]);

  const categories = useMemo(() => {
    const set = new Set(tasks.map((t) => t.category));
    return Array.from(set);
  }, [tasks]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "completed").length;
    const inProgress = tasks.filter((t) => t.status === "in_progress").length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, percent };
  }, [tasks]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedDoc(true);
    setTimeout(() => setCopiedDoc(false), 2000);
  };

  return (
    <div className={`mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 ${loading || saving || storageError ? "pointer-events-none opacity-70" : ""}`}>
      {loading && <p className="mb-4 text-sm text-ink-soft">Loading your projects...</p>}
      {saving && <p className="mb-4 text-sm text-ink-soft">Saving changes...</p>}
      {storageError && <p role="alert" className="mb-4 rounded-ap border border-red-500 p-3 text-sm text-red-600">{storageError} Your workspace could not be loaded or saved. The zero counts below are not confirmed. Reload to retry.</p>}
      {legacyDraft && <div className="mb-5 rounded-ap border border-brand p-4 text-sm text-ink">
        <p>This browser has older project drafts with no account owner. Import these drafts into this account?</p>
        <div className="mt-3 flex gap-3"><button type="button" disabled={saving} className="rounded-ap bg-brand px-3 py-2 text-white" onClick={() => void decideLegacyImport(true)}>Import into my account</button>
        <button type="button" className="rounded-ap border border-line px-3 py-2" onClick={() => void decideLegacyImport(false)}>No, leave them on this browser</button></div>
      </div>}
      {!loaded && !loading && <p className="text-sm text-ink-soft">Your saved workspace cannot be shown until storage is available.</p>}
      {loaded && <>
      {/* Workspace Header */}
      <header className="mb-8 flex flex-col justify-between gap-4 border-b border-line pb-6 md:flex-row md:items-end">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand">
            <Robot className="h-4 w-4" />
            <span>Project Management</span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {agentSetup?.artistName || "Artist"} Operations Workspace
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Draft and track private tasks on your account. Changes sync across devices after saving.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setIsNewTaskOpen(true)}
            className="flex items-center gap-2 rounded-ap bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-ap transition-colors hover:bg-brand-deep"
          >
            <Plus className="h-4 w-4" />
            <span>Add Task</span>
          </button>
          <Link
            href="/app/epk"
            target="_blank"
            className="flex items-center gap-2 rounded-ap border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink shadow-ap transition-colors hover:border-brand hover:text-brand"
          >
            <span>Build an EPK</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      {/* Progress & Milestone Overview Bar */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-ap border border-line bg-card p-4 shadow-ap">
          <p className="text-xs font-semibold text-ink-soft">Roadmap Completion</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-ink">{stats.percent}%</span>
            <span className="text-xs text-ink-soft">({stats.completed}/{stats.total} tasks)</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-brand transition-all duration-500"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
        </div>

        <div className="rounded-ap border border-line bg-card p-4 shadow-ap">
          <p className="text-xs font-semibold text-ink-soft">Active In-Flight</p>
          <p className="mt-2 font-display text-2xl font-bold text-amber-500">{stats.inProgress} Tasks</p>
          <p className="mt-1 text-xs text-ink-soft">Tasks marked in progress in your account</p>
        </div>

        <div className="rounded-ap border border-line bg-card p-4 shadow-ap">
          <p className="text-xs font-semibold text-ink-soft">Personalized Agent</p>
          <div className="mt-2 flex items-center gap-2">
            <span className={`inline-block h-2 w-2 rounded-full ${agentSetup ? "bg-emerald-500" : "bg-ink-faint"}`} />
            <p className="font-display text-lg font-bold text-ink">{agentSetup?.agentName || "Not configured"}</p>
          </div>
          <p className="mt-1 text-xs text-ink-soft">{agentSetup ? "Your saved agent setup" : "No agent setup saved to this account."}</p>
        </div>

        <div className="rounded-ap border border-line bg-card p-4 shadow-ap">
          <p className="text-xs font-semibold text-ink-soft">Next Task</p>
          <p className="mt-2 text-sm font-semibold text-ink line-clamp-1">
            {tasks.find((t) => t.status === "todo")?.title || "No tasks created yet"}
          </p>
          <p className="mt-1 text-xs text-brand font-medium">Add and track tasks here</p>
        </div>
      </div>

      {/* Navigation View Tabs */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <nav className="flex max-w-full space-x-1 overflow-x-auto sm:space-x-2">
          <button
            type="button"
            onClick={() => setActiveTab("board")}
            className={`flex items-center gap-2 rounded-ap px-3.5 py-2 text-sm font-semibold transition-colors ${
              activeTab === "board"
                ? "bg-brand text-white shadow-ap"
                : "text-ink-soft hover:bg-muted hover:text-ink"
            }`}
          >
            <Kanban className="h-4 w-4" />
            <span>Board (Kanban)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("list")}
            className={`flex items-center gap-2 rounded-ap px-3.5 py-2 text-sm font-semibold transition-colors ${
              activeTab === "list"
                ? "bg-brand text-white shadow-ap"
                : "text-ink-soft hover:bg-muted hover:text-ink"
            }`}
          >
            <ListBullets className="h-4 w-4" />
            <span>List View</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("roadmap")}
            className={`flex items-center gap-2 rounded-ap px-3.5 py-2 text-sm font-semibold transition-colors ${
              activeTab === "roadmap"
                ? "bg-brand text-white shadow-ap"
                : "text-ink-soft hover:bg-muted hover:text-ink"
            }`}
          >
            <CalendarBlank className="h-4 w-4" />
            <span>Suggested 4-Phase Guide</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("business_plan")}
            className={`flex items-center gap-2 rounded-ap px-3.5 py-2 text-sm font-semibold transition-colors ${
              activeTab === "business_plan"
                ? "bg-brand text-white shadow-ap"
                : "text-ink-soft hover:bg-muted hover:text-ink"
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>Business Plan</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("soul")}
            className={`flex items-center gap-2 rounded-ap px-3.5 py-2 text-sm font-semibold transition-colors ${
              activeTab === "soul"
                ? "bg-brand text-white shadow-ap"
                : "text-ink-soft hover:bg-muted hover:text-ink"
            }`}
          >
            <Sparkle className="h-4 w-4" />
            <span>Agent Soul (soul.md)</span>
          </button>
        </nav>

        {/* Filter & Search Bar */}
        {(activeTab === "board" || activeTab === "list") && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <MagnifyingGlass className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 rounded-ap border border-line bg-card pl-9 pr-3 text-xs text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="h-9 rounded-ap border border-line bg-card px-2.5 text-xs text-ink focus:border-brand focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* ----------------- TAB: BOARD (KANBAN) ----------------- */}
      {activeTab === "board" && (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {STATUS_COLUMNS.map((col) => {
            const columnTasks = filteredTasks.filter((t) => t.status === col.id);
            return (
              <div key={col.id} className="flex flex-col rounded-ap border border-line bg-muted/40 p-4">
                <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${col.id === 'completed' ? 'bg-emerald-500' : col.id === 'in_progress' ? 'bg-brand' : col.id === 'review' ? 'bg-amber-500' : 'bg-ink-faint'}`} />
                    <h3 className="font-display text-sm font-bold text-ink">{col.label}</h3>
                  </div>
                  <span className="rounded-full bg-card px-2 py-0.5 text-xs font-semibold text-ink-soft">
                    {columnTasks.length}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-3">
                  {columnTasks.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center rounded-ap border border-dashed border-line p-6 text-center text-xs text-ink-faint">
                      No tasks in this stage
                    </div>
                  ) : (
                    columnTasks.map((task) => (
                      <div
                        key={task.id}
                        className="group relative rounded-ap border border-line bg-card p-4 shadow-ap transition-shadow hover:shadow-md"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="rounded bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand">
                            {task.category}
                          </span>
                          <span
                            className={`text-[10px] font-semibold uppercase ${
                              task.priority === "high"
                                ? "text-rose-500"
                                : task.priority === "medium"
                                ? "text-amber-500"
                                : "text-ink-soft"
                            }`}
                          >
                            {task.priority}
                          </span>
                        </div>

                        <h4 className="mt-2 text-sm font-semibold text-ink group-hover:text-brand">
                          {task.title}
                        </h4>
                        <p className="mt-1 text-xs text-ink-soft line-clamp-2">{task.description}</p>

                        <div className="mt-3 flex items-center justify-between border-t border-line/60 pt-3 text-[11px] text-ink-soft">
                          <div className="flex items-center gap-1.5">
                            {task.assignee.includes("Agent") ? (
                              <Robot className="h-3.5 w-3.5 text-brand" />
                            ) : (
                              <User className="h-3.5 w-3.5 text-ink-soft" />
                            )}
                            <span>{task.assignee}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{task.dueDateOffsetDays}d</span>
                          </div>
                        </div>

                        {/* Interactive Task Action Bar */}
                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/60 pt-2">
                          <select
                            value={task.status}
                            onChange={(e) => handleUpdateStatus(task.id, e.target.value as RoadmapTask["status"])}
                            className="rounded border border-line bg-muted/50 px-1.5 py-0.5 text-[10px] text-ink focus:outline-none"
                          >
                            <option value="todo">To Do</option>
                            <option value="in_progress">In Progress</option>
                            <option value="review">Review</option>
                            <option value="completed">Done</option>
                          </select>

                          <Link
                            href={`/app?seed=${encodeURIComponent(task.starterPrompt)}`}
                            className="inline-flex items-center gap-1 rounded bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand hover:bg-brand hover:text-white"
                          >
                            <span>Run with Artie</span>
                            <ArrowRight className="h-2.5 w-2.5" />
                          </Link>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ----------------- TAB: LIST VIEW ----------------- */}
      {activeTab === "list" && (
        <div className="overflow-hidden rounded-ap border border-line bg-card shadow-ap">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-ink">
              <thead className="border-b border-line bg-muted/60 text-xs font-semibold uppercase text-ink-soft">
                <tr>
                  <th scope="col" className="w-10 px-4 py-3"></th>
                  <th scope="col" className="px-4 py-3">Task Name</th>
                  <th scope="col" className="px-4 py-3">Phase</th>
                  <th scope="col" className="px-4 py-3">Category</th>
                  <th scope="col" className="px-4 py-3">Assignee</th>
                  <th scope="col" className="px-4 py-3">Priority</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredTasks.map((task) => (
                  <tr key={task.id} className="transition-colors hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateStatus(
                            task.id,
                            task.status === "completed" ? "todo" : "completed"
                          )
                        }
                        className="text-ink-soft hover:text-brand"
                      >
                        {task.status === "completed" ? (
                          <CheckCircle className="h-5 w-5 text-emerald-500" weight="fill" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-ink">{task.title}</div>
                      <div className="text-xs text-ink-soft line-clamp-1">{task.description}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-soft whitespace-nowrap">
                      {task.phase}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-brand">
                        {task.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-soft whitespace-nowrap">
                      {task.assignee}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold uppercase whitespace-nowrap">
                      <span
                        className={
                          task.priority === "high"
                            ? "text-rose-500"
                            : task.priority === "medium"
                            ? "text-amber-500"
                            : "text-ink-soft"
                        }
                      >
                        {task.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          task.status === "completed"
                            ? "bg-emerald-500/10 text-emerald-500"
                            : task.status === "in_progress"
                            ? "bg-brand/10 text-brand"
                            : task.status === "review"
                            ? "bg-amber-500/10 text-amber-500"
                            : "bg-muted text-ink-soft"
                        }`}
                      >
                        {task.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/app?seed=${encodeURIComponent(task.starterPrompt)}`}
                          className="rounded-ap bg-brand/10 px-3 py-1 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                        >
                          Execute
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteTask(task.id)}
                          className="text-ink-faint hover:text-rose-500"
                          title="Delete task"
                        >
                          <Trash className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ----------------- TAB: 4-PHASE ROADMAP ----------------- */}
      {activeTab === "roadmap" && (
        <div className="space-y-6">
          {[
            {
              phase: "Phase 1: Foundation",
              timeframe: "Days 1–30",
              title: "Legal Entity, Free EIN & PRO Registration",
              description:
                "A suggested sequence: consider an EIN, songwriter and publisher PRO registrations, and SoundExchange if relevant to your work.",
              color: "border-blue-500 bg-blue-500/5",
            },
            {
              phase: "Phase 2: Catalogue & Royalties",
              timeframe: "Days 31–60",
              title: "Split Sheets, Master Registration & Executive EPK",
              description:
                "A suggested sequence: review split sheets, master ownership, stems, and EPK materials.",
              color: "border-purple-500 bg-purple-500/5",
            },
            {
              phase: "Phase 3: Rollout & Audience",
              timeframe: "Days 61–90",
              title: "Waterfall Release Strategy & Venue Pitching",
              description:
                "A suggested sequence: plan release timing, submissions, and local venue outreach.",
              color: "border-amber-500 bg-amber-500/5",
            },
            {
              phase: "Phase 4: Revenue & Wealth",
              timeframe: "Days 91–180+",
              title: "Sync Placement, High-Margin Merch & 72-Year Wealth",
              description:
                "A suggested sequence: explore sync, merchandise, and copyright administration.",
              color: "border-emerald-500 bg-emerald-500/5",
            },
          ].map((block, idx) => {
            const phaseTasks = tasks.filter((t) => t.phase.includes(block.phase));
            const completedCount = phaseTasks.filter((t) => t.status === "completed").length;
            const progress = phaseTasks.length > 0 ? Math.round((completedCount / phaseTasks.length) * 100) : 0;

            return (
              <div
                key={block.phase}
                className={`rounded-ap border-l-4 ${block.color} border-line bg-card p-6 shadow-ap`}
              >
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-brand">
                        {block.phase}
                      </span>
                      <span className="text-xs text-ink-soft">({block.timeframe})</span>
                    </div>
                    <h3 className="mt-1 font-display text-xl font-bold text-ink">{block.title}</h3>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-ink">{progress}% Done</span>
                    <p className="text-xs text-ink-soft">
                      {completedCount} of {phaseTasks.length} tasks
                    </p>
                  </div>
                </div>

                <p className="mt-2 text-sm text-ink-soft">{block.description}</p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {phaseTasks.map((task) => (
                    <div
                      key={task.id}
                      className="rounded border border-line bg-muted/40 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-ink">{task.title}</span>
                        {task.status === "completed" ? (
                          <CheckCircle className="h-4 w-4 text-emerald-500" weight="fill" />
                        ) : (
                          <Circle className="h-4 w-4 text-ink-faint" />
                        )}
                      </div>
                      <p className="mt-1 text-ink-soft line-clamp-2">{task.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ----------------- TAB: BUSINESS PLAN ----------------- */}
      {activeTab === "business_plan" && (
        <div className="rounded-ap border border-line bg-card p-6 shadow-ap sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink">
                {agentSetup?.artistName} 6-Pillar Business Plan
              </h2>
              <p className="text-xs text-ink-soft">Saved to your account</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyToClipboard(agentSetup?.businessPlanMarkdown || "")}
                className="flex items-center gap-1.5 rounded-ap border border-line bg-muted px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand"
              >
                {copiedDoc ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedDoc ? "Copied" : "Copy Markdown"}</span>
              </button>
            </div>
          </div>

          <div className="prose prose-sm max-w-none dark:prose-invert">
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-ink">
              {agentSetup?.businessPlanMarkdown}
            </pre>
          </div>
        </div>
      )}

      {/* ----------------- TAB: AGENT SOUL (soul.md) ----------------- */}
      {activeTab === "soul" && (
        <div className="rounded-ap border border-line bg-card p-6 shadow-ap sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
                <Sparkle className="h-4 w-4" />
                <span>Local Agent Setup</span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-ink">
                {agentSetup?.agentName} (soul.md)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => copyToClipboard(agentSetup?.soulContent || "")}
              className="flex items-center gap-1.5 rounded-ap border border-line bg-muted px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand"
            >
              {copiedDoc ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedDoc ? "Copied" : "Copy soul.md"}</span>
            </button>
          </div>

          <div className="rounded-ap border border-line bg-muted/60 p-4">
            <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-ink">
              {agentSetup?.soulContent}
            </pre>
          </div>
        </div>
      )}

      {/* ----------------- MODAL: ADD TASK ----------------- */}
      {isNewTaskOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-ap border border-line bg-card p-6 shadow-ap">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="font-display text-lg font-bold text-ink">Add Roadmap Task</h3>
              <button
                type="button"
                onClick={() => setIsNewTaskOpen(false)}
                className="text-ink-soft hover:text-ink"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Pitch Single to 10 College Radio Stations"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="mt-1 w-full rounded border border-line bg-muted/50 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">Description</label>
                <textarea
                  rows={3}
                  placeholder="Context and deliverable requirements..."
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  className="mt-1 w-full rounded border border-line bg-muted/50 px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">Category</label>
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value as RoadmapTask["category"])}
                    className="mt-1 w-full rounded border border-line bg-muted/50 px-2 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  >
                    <option value="Legal & Entity">Legal & Entity</option>
                    <option value="PRO & Royalties">PRO & Royalties</option>
                    <option value="Catalogue & Assets">Catalogue & Assets</option>
                    <option value="Marketing & PR">Marketing & PR</option>
                    <option value="Live & Booking">Live & Booking</option>
                    <option value="Monetization">Monetization</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink">Phase</label>
                  <select
                    value={newTaskPhase}
                    onChange={(e) => setNewTaskPhase(e.target.value as RoadmapTask["phase"])}
                    className="mt-1 w-full rounded border border-line bg-muted/50 px-2 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  >
                    <option value="Phase 1: Foundation">Phase 1: Foundation</option>
                    <option value="Phase 2: Catalogue & Royalties">Phase 2: Catalogue & Royalties</option>
                    <option value="Phase 3: Rollout & Audience">Phase 3: Rollout & Audience</option>
                    <option value="Phase 4: Revenue & Wealth">Phase 4: Revenue & Wealth</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink">Priority</label>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as RoadmapTask["priority"])}
                    className="mt-1 w-full rounded border border-line bg-muted/50 px-2 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink">Assignee</label>
                  <select
                    value={newTaskAssignee}
                    onChange={(e) => setNewTaskAssignee(e.target.value as RoadmapTask["assignee"])}
                    className="mt-1 w-full rounded border border-line bg-muted/50 px-2 py-1.5 text-xs text-ink focus:border-brand focus:outline-none"
                  >
                    <option value="Artie (Agent)">Artie (Agent)</option>
                    <option value="Artist (You)">Artist (You)</option>
                    <option value="Collaborative">Collaborative</option>
                  </select>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2 border-t border-line pt-3">
                <button
                  type="button"
                  onClick={() => setIsNewTaskOpen(false)}
                  className="rounded px-4 py-2 text-xs font-semibold text-ink-soft hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-deep"
                >
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </>}
    </div>
  );
}
