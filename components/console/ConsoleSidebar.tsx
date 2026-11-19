"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AddressBook,
  Bell,
  BookOpen,
  CaretDown,
  Chats,
  ChatsCircle,
  FileText,
  Files,
  Fire,
  FolderOpen,
  FolderSimple,
  Globe,
  House,
  IdentificationCard,
  MagnifyingGlass,
  PencilSimple,
  PlugsConnected,
  Robot,
  Sidebar as SidebarIcon,
  Sparkle,
  Storefront,
  GearSix,
  GraduationCap,
  List,
  UploadSimple,
  User,
  Users,
  VinylRecord,
  X,
  type Icon,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { CommandPalette } from "@/components/dashboard/CommandPalette";

/* One icon family (Phosphor) across the whole console. */

interface NavItem {
  href: string;
  label: string;
  icon: Icon;
  match: (path: string) => boolean;
}

/**
 * Sidebar sections — Phase 2 restructure (2026-11-18).
 *
 * Top-level sections, in working-day order: Home · Agent Workspace ·
 * Profile · Contracts · Directory · Catalogue · Academy · Files ·
 * Marketplace · Connections · Settings. Every destination that was in
 * the old sidebar is still here under its new section; 0 URLs changed,
 * 0 routes deleted. `match` functions are mutually exclusive by
 * construction, so exactly one item lights for any console route.
 *
 * WORKSPACE-COLLISION RESOLUTION (merge-log §3b.3 flag): the old
 * sidebar carried TWO items with the identical label "Workspace" — the
 * PRIMARY door to /app/workspace, and the redesign's WORKSPACE group
 * heading (Threads, CRM, Files, Contracts). That group heading is
 * DELETED. Its four items are redistributed: Threads → Agent Workspace,
 * CRM → Directory, Files → Files, Contracts → Contracts. Exactly one
 * nav entry now bears the exact label "Workspace" (the /app/workspace
 * door, kept in the Home section), and the new "Agent Workspace"
 * section is a different, qualified label whose items are Chat /
 * Projects / Threads / Agents — none of them is /app/workspace. The
 * old PRIMARY Workspace `match` also swallowed /app/projects,
 * /app/profile, and /app/catalog; those routes now light their own
 * sections, and the Workspace door matches /app/workspace only.
 */
interface NavSection {
  label: string;
  items: NavItem[];
}

const SECTIONS: NavSection[] = [
  {
    label: "Home",
    items: [
      {
        href: "/app/home",
        label: "Today",
        icon: House,
        match: (p) => p.startsWith("/app/home") || p.startsWith("/app/overview"),
      },
      {
        href: "/app/workspace",
        label: "Workspace",
        icon: FolderOpen,
        match: (p) => p === "/app/workspace",
      },
    ],
  },
  {
    label: "Agent Workspace",
    items: [
      {
        href: "/app",
        label: "Chat",
        icon: ChatsCircle,
        match: (p) => p === "/app",
      },
      {
        href: "/app/projects",
        label: "Projects",
        icon: FolderSimple,
        match: (p) => p.startsWith("/app/projects"),
      },
      {
        href: "/app/threads",
        label: "Threads",
        icon: Chats,
        match: (p) => p.startsWith("/app/threads"),
      },
      {
        href: "/app/agents",
        label: "Agents",
        icon: Robot,
        match: (p) => p.startsWith("/app/agents") || p.startsWith("/app/desks"),
      },
    ],
  },
  {
    label: "Profile",
    items: [
      {
        href: "/app/profile",
        label: "Artist profile",
        icon: User,
        match: (p) => p.startsWith("/app/profile") || p.startsWith("/app/vault/identity"),
      },
      {
        href: "/app/epk",
        label: "EPKs",
        icon: IdentificationCard,
        match: (p) => p.startsWith("/app/epk"),
      },
      {
        // Cross-link, not a second owner: the Settings section below
        // owns the active state for /app/settings. This item exists so
        // the account-and-tier view (getTier / profiles.tier, billing
        // portal) is one tap from Profile; no new billing logic.
        href: "/app/settings",
        label: "Account & tier",
        icon: GearSix,
        match: () => false,
      },
    ],
  },
  {
    label: "Contracts",
    items: [
      {
        href: "/app/contracts",
        label: "Contracts",
        icon: FileText,
        match: (p) => p.startsWith("/app/contracts"),
      },
      {
        href: "/app/vault/contracts",
        label: "Vault contracts",
        icon: Files,
        match: (p) => p.startsWith("/app/vault/contracts"),
      },
    ],
  },
  {
    label: "Directory",
    items: [
      {
        href: "/app/shop/directory",
        label: "Directory",
        icon: Users,
        match: (p) => p.startsWith("/app/shop/directory"),
      },
      {
        href: "/app/crm",
        label: "Contacts",
        icon: AddressBook,
        match: (p) => p.startsWith("/app/crm"),
      },
      {
        href: "/directory",
        label: "Public directory",
        icon: Globe,
        match: (p) => p.startsWith("/directory"),
      },
    ],
  },
  {
    label: "Catalogue",
    items: [
      {
        href: "/app/catalog",
        label: "Catalogue",
        icon: VinylRecord,
        match: (p) =>
          p.startsWith("/app/catalog") && !p.startsWith("/app/catalog/upload"),
      },
      {
        href: "/app/catalog/upload",
        label: "Add a song",
        icon: UploadSimple,
        match: (p) => p.startsWith("/app/catalog/upload"),
      },
      {
        href: "/app/library",
        label: "Library",
        icon: Files,
        match: (p) => p === "/app/library",
      },
    ],
  },
  {
    label: "Academy",
    items: [
      {
        href: "/academy/dashboard",
        label: "My learning",
        icon: GraduationCap,
        match: (p) => p.startsWith("/academy/dashboard") || p.startsWith("/learn"),
      },
      {
        href: "/academy",
        label: "Courses",
        icon: BookOpen,
        match: (p) =>
          p.startsWith("/academy") && !p.startsWith("/academy/dashboard"),
      },
    ],
  },
  {
    label: "Files",
    items: [
      {
        href: "/app/files",
        label: "Files",
        icon: Files,
        match: (p) => p.startsWith("/app/files"),
      },
      {
        href: "/app/vault",
        label: "Vault",
        icon: FolderOpen,
        match: (p) => p === "/app/vault",
      },
    ],
  },
  {
    label: "Marketplace",
    items: [
      {
        href: "/app/shop",
        label: "Marketplace",
        icon: Storefront,
        match: (p) => p.startsWith("/app/shop") && !p.startsWith("/app/shop/directory"),
      },
      {
        href: "/app/agent-services",
        label: "Services",
        icon: Sparkle,
        match: (p) => p.startsWith("/app/agent-services"),
      },
    ],
  },
  {
    label: "Connections",
    items: [
      {
        href: "/app/connections",
        label: "Connections",
        icon: PlugsConnected,
        match: (p) => p.startsWith("/app/connections"),
      },
    ],
  },
  {
    label: "Settings",
    items: [
      {
        href: "/app/settings",
        label: "Settings",
        icon: GearSix,
        match: (p) => p.startsWith("/app/settings"),
      },
    ],
  },
];

/** Recent saved outputs (sidebar-08's "projects" group). Hides itself on any error. */
function RecentOutputs({ onNavigate }: { onNavigate?: () => void }) {
  const [items, setItems] = useState<{ id: string; title: string; typeLabel: string; href: string }[]>([]);
  useEffect(() => {
    let live = true;
    fetch("/api/library")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (live && d?.items) setItems(d.items.slice(0, 4)); })
      .catch(() => null);
    return () => { live = false; };
  }, []);
  if (!items.length) return null;
  return (
    <div>
      <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-faint">Recent</p>
      <ul className="mt-2 space-y-0.5">
        {items.map((i) => (
          <li key={i.id}>
            <Link
              href={i.href}
              onClick={onNavigate}
              className="flex items-center gap-2 rounded-ap px-3 py-1.5 text-sm text-ink-soft transition hover:bg-muted hover:text-ink"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate">{i.title}</span>
              <span className="shrink-0 text-[10px] uppercase tracking-wide text-ink-faint">{i.typeLabel}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BrandMark({ collapsed }: { collapsed: boolean }) {
  return (
    <Link
      href="/app"
      className={cn(
        "flex items-center gap-3",
        collapsed ? "justify-center px-0" : "px-2",
      )}
      title="Artispreneur agent console"
    >
      <Image
        src="/artispreneur-logo.png"
        alt="Artispreneur"
        width={40}
        height={40}
        className="h-10 w-10 shrink-0 rounded-full"
        priority
      />
      {!collapsed && (
        <span className="leading-tight">
          <span className="block font-display text-lg text-ink">Artispreneur</span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-brand">
            Agent console
          </span>
        </span>
      )}
    </Link>
  );
}

function NewChatButton({ collapsed }: { collapsed: boolean }) {
  const router = useRouter();
  const go = () => router.push(`/app?t=${Date.now()}`);
  if (collapsed) {
    return (
      <button
        type="button"
        onClick={go}
        title="New chat"
        aria-label="New chat"
        className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white shadow-ap transition hover:bg-brand-deep"
      >
        <PencilSimple className="h-5 w-5" />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={go}
      className="flex w-full items-center justify-center gap-2 rounded-ap bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-ap transition hover:bg-brand-deep"
    >
      <PencilSimple className="h-4 w-4" />
      New chat
    </button>
  );
}

/** Small XP/level card wired to the Academy gamification API. Hides on error. */
function XpCard({ collapsed }: { collapsed: boolean }) {
  const [stats, setStats] = useState<{
    level: number;
    xpIntoLevel: number;
    xpForNextLevel: number;
    currentStreak: number;
  } | null>(null);

  useEffect(() => {
    fetch("/api/academy/dashboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) =>
        d ? setStats({ level: d.level, xpIntoLevel: d.xpIntoLevel, xpForNextLevel: d.xpForNextLevel, currentStreak: d.currentStreak }) : null,
      )
      .catch(() => null);
  }, []);

  if (!stats) return null;
  const pct = Math.max(
    4,
    Math.round((stats.xpIntoLevel / Math.max(1, stats.xpForNextLevel)) * 100),
  );
  if (collapsed) {
    return (
      <Link
        href="/academy/dashboard"
        title={`Level ${stats.level} · ${stats.currentStreak}-day streak`}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/60 bg-gold-soft/50 font-display text-sm font-bold text-ink"
      >
        {stats.level}
      </Link>
    );
  }
  return (
    <Link
      href="/academy/dashboard"
      className="block rounded-ap border border-line bg-bg p-3 transition hover:border-gold/60"
    >
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-ink">Level {stats.level}</span>
        <span className="flex items-center gap-1 font-semibold text-ink-soft">
          <Fire className="h-3.5 w-3.5 text-brand" weight="fill" />
          {stats.currentStreak}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand to-gold"
          style={{ width: `${pct}%` }}
        />
      </div>
    </Link>
  );
}

function NavItemRow({
  item,
  collapsed,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = item.match(pathname);
  const Icon = item.icon;
  return (
    <li>
      <Link
        href={item.href}
        onClick={onNavigate}
        title={collapsed ? item.label : undefined}
        className={cn(
          "group relative flex items-center rounded-ap text-sm transition",
          collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2",
          active
            ? "bg-brand/10 font-semibold text-brand"
            : "text-ink-soft hover:bg-muted hover:text-ink",
        )}
      >
        {active && !collapsed && (
          <span
            className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-brand"
            aria-hidden
          />
        )}
        <Icon className="h-5 w-5 shrink-0" />
        {!collapsed && item.label}
        {collapsed && (
          <span className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg border border-line bg-ink px-2.5 py-1.5 text-xs font-semibold text-gold-soft opacity-0 shadow-ap transition-opacity group-hover:opacity-100">
            {item.label}
          </span>
        )}
      </Link>
    </li>
  );
}

function SidebarBody({
  collapsed,
  email,
  onNavigate,
}: {
  collapsed: boolean;
  email?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col py-5">
      <div className={cn(collapsed ? "px-2" : "px-4")}>
        <BrandMark collapsed={collapsed} />
      </div>
      <div
        className={cn(
          "mt-5 flex",
          collapsed ? "justify-center px-2" : "px-4",
        )}
      >
        <NewChatButton collapsed={collapsed} />
      </div>

      <div className="mt-4 flex-1 overflow-y-auto">
        <nav aria-label="Primary" className={cn("space-y-6", collapsed ? "px-2" : "px-4")}>
          {SECTIONS.map((section) => (
            <div key={section.label}>
              {!collapsed && (
                <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-faint">
                  {section.label}
                </p>
              )}
              <ul className={cn("space-y-0.5", !collapsed && "mt-2")}>
                {section.items.map((item) => (
                  <NavItemRow key={item.href + item.label} item={item} collapsed={collapsed} onNavigate={onNavigate} />
                ))}
              </ul>
            </div>
          ))}
          {!collapsed && <RecentOutputs onNavigate={onNavigate} />}
        </nav>
      </div>

      <div className={cn("mt-4 space-y-3 border-t border-line pt-4", collapsed ? "px-2" : "px-4")}>
        <XpCard collapsed={collapsed} />
        <div className={cn(!collapsed && "px-1")}>
          {collapsed ? (
            <span title={email ? `Sign out (${email})` : "Sign out"}>
              <SignOutButton iconOnly email={email} />
            </span>
          ) : (
            <SignOutButton email={email} />
          )}
        </div>
        {!collapsed && (
          <p className="px-3 text-[10px] text-ink-faint">
            Signed in{email ? ` as ${email}` : ""}
          </p>
        )}
      </div>
    </div>
  );
}

export function ConsoleSidebar({
  collapsed,
  email,
}: {
  collapsed: boolean;
  email?: string;
}) {
  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 hidden bg-muted transition-[width] duration-200 lg:block",
        collapsed ? "w-[var(--ap-rail-w)]" : "w-[var(--ap-sidebar-w)]",
      )}
    >
      <SidebarBody collapsed={collapsed} email={email} />
    </aside>
  );
}

export function MobileConsoleNav({ email }: { email?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="sticky top-0 z-30 flex h-[var(--ap-topbar-h)] items-center justify-between border-b border-line bg-bg/95 px-4 backdrop-blur lg:hidden">
        <BrandMark collapsed={false} />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-ap p-2 text-ink-soft transition hover:bg-muted hover:text-ink"
          aria-label="Open navigation"
        >
          <List className="h-6 w-6" />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <aside className="absolute left-0 top-0 h-full w-[var(--ap-sidebar-w)] border-r border-line bg-elevated shadow-ap">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-5 rounded-ap p-2 text-ink-soft hover:bg-muted"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarBody collapsed={false} email={email} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}

/** Top bar for desktop: sidebar toggle, new chat, section title, account. */
export function ConsoleTopBar({
  collapsed,
  onToggle,
  email,
}: {
  collapsed: boolean;
  onToggle: () => void;
  email?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Cmd-K / Ctrl-K opens the command palette from anywhere in the console.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const title = (() => {
    if (pathname === "/app") return "Chat";
    if (pathname.startsWith("/app/threads")) return "Agent Workspace";
    if (pathname.startsWith("/app/crm")) return "Contacts";
    if (pathname.startsWith("/app/files")) return "Files";
    if (pathname.startsWith("/app/contracts")) return "Contracts";
    if (pathname.startsWith("/app/vault/contracts")) return "Vault contracts";
    if (pathname.startsWith("/app/vault")) return "Vault";
    if (pathname.startsWith("/app/desks") || pathname.startsWith("/app/agents"))
      return "Agents";
    if (pathname.startsWith("/app/projects")) return "Projects";
    if (pathname.startsWith("/app/overview") || pathname.startsWith("/app/home"))
      return "Today";
    if (pathname.startsWith("/app/workspace")) return "Workspace";
    if (pathname.startsWith("/app/profile")) return "Artist Profile";
    if (pathname.startsWith("/app/agent-services")) return "Services";
    if (pathname.startsWith("/app/shop/directory")) return "Directory";
    if (pathname.startsWith("/app/shop")) return "Marketplace";
    if (pathname.startsWith("/app/catalog/upload")) return "Add a song";
    if (pathname.startsWith("/app/catalog")) return "Catalogue";
    if (pathname.startsWith("/app/library")) return "Library";
    if (pathname.startsWith("/app/epk")) return "Electronic Press Kits";
    if (pathname.startsWith("/app/connections")) return "Connections";
    if (pathname.startsWith("/app/settings")) return "Settings";
    if (pathname.startsWith("/academy/dashboard") || pathname.startsWith("/learn"))
      return "My Learning";
    if (pathname.startsWith("/academy")) return "Academy";
    if (pathname.startsWith("/directory")) return "Directory";
    return "Console";
  })();

  return (
    <div className="sticky top-0 z-30 hidden h-[var(--ap-topbar-h)] items-center gap-2 border-b border-line bg-bg/95 px-4 backdrop-blur lg:flex">
      <button
        type="button"
        onClick={onToggle}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="rounded-ap p-2 text-ink-soft transition hover:bg-muted hover:text-ink"
      >
        <SidebarIcon className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => router.push(`/app?t=${Date.now()}`)}
        title="New chat"
        aria-label="New chat"
        className="rounded-ap p-2 text-ink-soft transition hover:bg-muted hover:text-ink"
      >
        <PencilSimple className="h-5 w-5" />
      </button>
      <span className="mx-1 h-5 w-px bg-line" aria-hidden />
      <h1 className="font-display text-lg font-bold text-ink mr-2">{title}</h1>

      {/* Select Agent dropdown (Mockup Screen 2) */}
      <div className="relative">
        <select
          onChange={(e) => {
            const val = e.target.value;
            if (val === "main") router.push("/app");
            else router.push(`/app/desks/go?kind=${encodeURIComponent(val)}`);
          }}
          className="appearance-none rounded-ap border border-line bg-card py-1.5 pl-8 pr-7 text-xs font-semibold text-ink shadow-sm hover:border-brand/60 focus:border-brand focus:outline-none cursor-pointer"
          defaultValue="main"
        >
          <option value="main">Select agent: Manager</option>
          <option value="press">Publicist</option>
          <option value="release">Release Manager</option>
          <option value="business">Business Manager</option>
          <option value="booking">Booking Agent</option>
          <option value="content">Content Director</option>
          <option value="outreach">Outreach Manager</option>
        </select>
        <Robot className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-brand" />
        <CaretDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-ink-faint" />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          title="Search (Cmd-K)"
          aria-label="Search and navigate"
          className="hidden items-center gap-2 rounded-ap border border-line bg-elevated px-3 py-1.5 text-sm text-ink-soft transition hover:bg-muted hover:text-ink sm:flex"
        >
          <MagnifyingGlass className="h-4 w-4" aria-hidden />
          Search
          <kbd className="rounded border border-line bg-muted px-1.5 py-0.5 text-[11px] font-medium">
            ⌘K
          </kbd>
        </button>
        <button
          type="button"
          title="Notifications"
          aria-label="Notifications"
          className="relative rounded-ap p-2 text-ink-soft transition hover:bg-muted hover:text-ink"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-brand" />
        </button>

        <Link
          href="/app/settings"
          title={email ?? "Account settings"}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-brand/10 font-display text-sm font-bold text-brand transition hover:bg-brand/20"
        >
          {(email?.[0] ?? "A").toUpperCase()}
        </Link>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
