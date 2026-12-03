import Link from "next/link";
import type { ReactNode } from "react";
import type { Icon as IconType } from "@phosphor-icons/react";
import { FolderSimple, Plus } from "@phosphor-icons/react/dist/ssr";
import { folderColorHex } from "@/lib/folders/shared";
import { cn } from "@/lib/utils";

/**
 * The "big box" building blocks shared by Contracts and Files: a roomy card
 * grid with a dashed "+" tile for adding things, section boxes, and item
 * boxes. Server-safe (no hooks); the clickable "+" tiles that open dialogs
 * live in the client launchers next to this file.
 */

export function BoxGrid({ children, className }: { children: ReactNode; className?: string }) {
  // Grid items may hold one-line truncated text: let them shrink below their content width.
  return <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 [&>*]:min-w-0", className)}>{children}</div>;
}

export const ADD_BOX_CLASS =
  "group flex min-h-[11rem] w-full flex-col items-center justify-center gap-2 rounded-ap border-2 border-dashed border-line bg-card p-5 text-center transition-colors hover:border-brand hover:bg-gold-soft/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";

export function AddBoxContent({ icon: Icon = Plus, title, body }: { icon?: IconType; title: string; body?: string }) {
  return (
    <>
      <span className="grid h-12 w-12 place-items-center rounded-full bg-muted text-brand transition-colors group-hover:bg-brand group-hover:text-white">
        <Icon className="h-6 w-6" weight="bold" />
      </span>
      <span className="font-display text-base font-bold text-ink">{title}</span>
      {body && <span className="max-w-[16rem] text-xs leading-relaxed text-ink-soft">{body}</span>}
    </>
  );
}

/** A dashed "+" tile that goes to another page. */
export function AddBoxLink({ href, icon, title, body }: { href: string; icon?: IconType; title: string; body?: string }) {
  return (
    <Link href={href} className={ADD_BOX_CLASS}>
      <AddBoxContent icon={icon} title={title} body={body} />
    </Link>
  );
}

/** A section (folder) box: its color, name and how many things are in it. */
export function SectionBox({
  href,
  name,
  color,
  count,
  noun,
  active = false,
  icon: Icon = FolderSimple,
}: {
  href: string;
  name: string;
  color?: string | null;
  count: number;
  /** "contract" or "file": pluralized with the count. */
  noun: string;
  active?: boolean;
  icon?: IconType;
}) {
  const hex = folderColorHex(color);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn("ap-card ap-card-interactive flex min-h-[11rem] flex-col justify-between p-5", active && "border-ink ring-1 ring-ink")}
    >
      <span className="grid h-12 w-12 place-items-center rounded-xl" style={{ color: hex, backgroundColor: `${hex}1f` }}>
        <Icon className="h-6 w-6" weight="fill" />
      </span>
      <span>
        <span className="block break-words font-display text-lg font-bold leading-snug text-ink">{name}</span>
        <span className="mt-0.5 block text-sm text-ink-soft">
          {count} {noun}
          {count === 1 ? "" : "s"}
        </span>
      </span>
    </Link>
  );
}

/** Where a page's items live: a link back to the whole list, or "Unfiled" when nothing is in a section. */
export function sectionNameFor(folderId: string | null | undefined, folders: { id: string; name: string }[]): string | null {
  if (!folderId) return null;
  return folders.find((f) => f.id === folderId)?.name ?? null;
}
