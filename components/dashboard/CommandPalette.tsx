"use client";

/**
 * Command palette (Cmd-K / Ctrl-K affordance for the console top bar).
 *
 * Searches only REAL destinations: console routes, project threads from
 * the existing localStorage store (lib/agent/projects.ts), and a
 * "Search CRM for …" action that routes to /app/crm?q=… (the CRM list
 * then queries the live directory API). It never invents results and
 * never claims a destination exists that does not.
 *
 * Open/close is owned by the top bar (ConsoleTopBar): the top bar owns
 * the ⌘K listener so the shortcut works while the palette is closed;
 * this component owns Esc / arrow / Enter handling while open.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AddressBook,
  BookOpen,
  ChatsCircle,
  FileText,
  Files,
  FolderOpen,
  FolderSimple,
  GearSix,
  GraduationCap,
  IdentificationCard,
  MagnifyingGlass,
  PencilSimple,
  PlugsConnected,
  Sparkle,
  SquaresFour,
  User,
  Users,
  VinylRecord,
  type Icon,
} from "@phosphor-icons/react";
import { fetchProjects } from "@/lib/agent/projects";
import { cn } from "@/lib/utils";

interface PaletteItem {
  id: string;
  group: "Navigate" | "Chats" | "Actions";
  label: string;
  hint?: string;
  icon: Icon;
  href: string;
}

const NAV_ITEMS: PaletteItem[] = [
  { id: "nav-chat", group: "Navigate", label: "Chat", icon: ChatsCircle, href: "/app" },
  { id: "nav-workspace", group: "Navigate", label: "Agent Workspace", hint: "Projects, threads, history", icon: ChatsCircle, href: "/app/threads" },
  { id: "nav-projects", group: "Navigate", label: "Projects", icon: FolderSimple, href: "/app/projects" },
  { id: "nav-home", group: "Navigate", label: "Today", hint: "Home", icon: SquaresFour, href: "/app/home" },
  { id: "nav-saved-workspace", group: "Navigate", label: "Workspace", hint: "Saved outputs", icon: FolderOpen, href: "/app/workspace" },
  { id: "nav-profile", group: "Navigate", label: "Artist profile", icon: User, href: "/app/profile" },
  { id: "nav-epk", group: "Navigate", label: "EPKs", icon: IdentificationCard, href: "/app/epk" },
  { id: "nav-crm", group: "Navigate", label: "Contacts", hint: "CRM — industry contacts", icon: AddressBook, href: "/app/crm" },
  { id: "nav-files", group: "Navigate", label: "Files", icon: Files, href: "/app/files" },
  { id: "nav-contracts", group: "Navigate", label: "Contracts", icon: FileText, href: "/app/contracts" },
  { id: "nav-services", group: "Navigate", label: "Services", icon: Sparkle, href: "/app/agent-services" },
  { id: "nav-catalog", group: "Navigate", label: "Catalogue", icon: VinylRecord, href: "/app/catalog" },
  { id: "nav-library", group: "Navigate", label: "Library", icon: Files, href: "/app/library" },
  { id: "nav-directory", group: "Navigate", label: "Directory", icon: Users, href: "/directory" },
  { id: "nav-directory-app", group: "Navigate", label: "Directory", hint: "In the console", icon: Users, href: "/app/shop/directory" },
  { id: "nav-connections", group: "Navigate", label: "Connections", icon: PlugsConnected, href: "/app/connections" },
  { id: "nav-learning", group: "Navigate", label: "My learning", icon: GraduationCap, href: "/academy/dashboard" },
  { id: "nav-courses", group: "Navigate", label: "Courses", icon: BookOpen, href: "/academy" },
  { id: "nav-settings", group: "Navigate", label: "Settings", icon: GearSix, href: "/app/settings" },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const [chatItems, setChatItems] = useState<PaletteItem[]>([]);
  // Total chats before the 20-item cap, for the "showing X of Y" note.
  const [chatTotal, setChatTotal] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load threads only while open, so the palette never hits the
  // network on pages that never use it. Focus returns to whatever had
  // it before the palette opened (F21) when the palette closes.
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    setQuery("");
    setSelected(0);
    let cancelled = false;
    fetchProjects()
      .then((projects) => {
        if (cancelled) return;
        const items: PaletteItem[] = [];
        for (const project of projects) {
          for (const thread of project.threads) {
            items.push({
              id: `chat-${thread.id}`,
              group: "Chats",
              label: thread.title,
              hint: project.name,
              icon: ChatsCircle,
              href: `/app/threads?thread=${thread.id}`,
            });
          }
        }
        setChatTotal(items.length);
        setChatItems(items.slice(0, 20));
      })
      .catch(() => {
        if (cancelled) return;
        setChatTotal(0);
        setChatItems([]);
      });
    const t = setTimeout(() => inputRef.current?.focus(), 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
  }, [open ]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const pool = [...NAV_ITEMS, ...chatItems];
    const matched = q
      ? pool.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            (item.hint ?? "").toLowerCase().includes(q),
        )
      : pool;
    const actions: PaletteItem[] = [
      {
        id: "action-new-chat",
        group: "Actions",
        label: "New chat",
        icon: PencilSimple,
        href: `/app?t=${Date.now()}`,
      },
    ];
    if (q) {
      actions.push({
        id: "action-search-crm",
        group: "Actions",
        label: `Search CRM for "${query.trim()}"`,
        hint: "Live directory search",
        icon: MagnifyingGlass,
        href: `/app/crm?q=${encodeURIComponent(query.trim())}`,
      });
    }
    // Actions stay visible even with a query; chats/nav filter by query.
    return [...matched, ...actions];
  }, [query, chatItems]);

  // Reset the highlight whenever the result set changes — not only
  // when its length changes, so typing that keeps the same count
  // cannot leave the highlight on a different item than expected.
  useEffect(() => {
    setSelected(0);
  }, [items]);

  // Keep the highlighted option visible inside the scroll region.
  useEffect(() => {
    if (!open) return;
    document
      .getElementById(`palette-option-${selected}`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, selected, items]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelected((s) => Math.min(s + 1, items.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelected((s) => Math.max(s - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        const item = items[selected];
        if (item) {
          onClose();
          router.push(item.href);
        }
      } else if (e.key === "Tab") {
        // Focus trap: the search input is the only tab stop in the
        // dialog (options are arrow-navigated), so Tab keeps focus
        // there instead of escaping to the page behind the overlay.
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items, selected, onClose, router]);

  if (!open) return null;

  const groups: PaletteItem["group"][] = ["Navigate", "Chats", "Actions"];
  let runningIndex = -1;

  return (
    <div className="fixed inset-0 z-[var(--ap-z-modal)] flex items-start justify-center px-4 pt-24">
      <div
        className="absolute inset-0 bg-[var(--ap-overlay)]"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-label="Search and navigate"
        className="animate-fade-in relative w-full max-w-xl overflow-hidden rounded-ap border border-line bg-elevated shadow-ap"
      >
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <MagnifyingGlass className="h-5 w-5 shrink-0 text-ink-faint" aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats, contacts, pages…"
            aria-label="Search chats, contacts, pages"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls="command-palette-listbox"
            aria-activedescendant={
              items[selected] ? `palette-option-${selected}` : undefined
            }
            className="flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-faint focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ap-brand)] focus-visible:outline-offset-2"
          />
          <kbd className="rounded-[var(--ap-radius-sm)] border border-line bg-muted px-1.5 py-0.5 text-[11px] font-medium text-ink-soft">
            esc
          </kbd>
        </div>
        <div
          id="command-palette-listbox"
          role="listbox"
          aria-label="Results"
          className="max-h-[55dvh] overflow-y-auto py-2"
        >
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ink-soft">
              No matches. Try a page name, a chat title, or a project name.
            </p>
          ) : (
            groups.map((group) => {
              const groupItems = items.filter((i) => i.group === group);
              if (groupItems.length === 0) return null;
              return (
                <div
                  key={group}
                  role="group"
                  aria-label={group}
                  className="mt-1 first:mt-0"
                >
                  <p className="px-4 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
                    {group}
                  </p>
                  {groupItems.map((item) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const Icon = item.icon;
                    const active = idx === selected;
                    return (
                      <div
                        key={item.id}
                        id={`palette-option-${idx}`}
                        role="option"
                        aria-selected={active}
                        onMouseEnter={() => setSelected(idx)}
                        onClick={() => {
                          onClose();
                          router.push(item.href);
                        }}
                        className={cn(
                          "flex w-full cursor-pointer items-center gap-3 px-4 py-2 text-left text-sm transition",
                          active ? "bg-brand/10 text-ink" : "text-ink-soft",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden />
                        <span className="min-w-0 flex-1 truncate font-medium text-ink">
                          {item.label}
                        </span>
                        {item.hint ? (
                          <span className="truncate text-xs text-ink-faint">
                            {item.hint}
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                  {group === "Chats" && chatTotal > 20 && (
                    <p className="px-4 pb-1 pt-1 text-xs text-ink-faint">
                      {query.trim()
                        ? `Showing ${groupItems.length} matching ${groupItems.length === 1 ? "chat" : "chats"} — search only covers the first 20 of ${chatTotal} chats loaded here.`
                        : `Showing 20 of ${chatTotal} chats — search only covers the first 20 chats loaded here.`}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
        <div className="border-t border-line bg-muted px-4 py-2 text-[11px] text-ink-faint">
          Chats are saved in this browser. CRM search queries the live directory.
        </div>
      </div>
    </div>
  );
}
