"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FolderSimplePlus } from "@phosphor-icons/react";
import Dialog from "@/components/library/Dialog";
import { ADD_BOX_CLASS, AddBoxContent } from "@/components/library/boxes";
import { Button } from "@/components/ui/button";
import {
  FOLDER_COLORS,
  FOLDER_COLOR_KEYS,
  FOLDER_NAME_MAX,
  SUGGESTED_FOLDERS,
  type FolderArea,
  type FolderColor,
} from "@/lib/folders/shared";
import { cn } from "@/lib/utils";

export interface CreatedFolder {
  id: string;
  name: string;
  color: FolderColor;
}

/** POST /api/folders. Returns the new section, or an error message in plain words. */
export async function createSection(area: FolderArea, name: string, color?: FolderColor): Promise<{ folder: CreatedFolder } | { error: string }> {
  const res = await fetch("/api/folders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ area, name, color }),
  }).catch(() => null);
  const body = (await res?.json().catch(() => null)) as { folder?: CreatedFolder; error?: string } | null;
  if (!res?.ok || !body?.folder) return { error: body?.error ?? "Couldn't create the section. Check your connection and try again." };
  return { folder: body.folder };
}

/** The "name it, pick a color" dialog. */
export function NewSectionDialog({
  area,
  open,
  onClose,
  onCreated,
}: {
  area: FolderArea;
  open: boolean;
  onClose: () => void;
  onCreated: (folder: CreatedFolder) => void;
}) {
  const [name, setName] = useState("");
  const [color, setColor] = useState<FolderColor>("slate");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const noun = area === "contracts" ? "contracts" : "files";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const result = await createSection(area, name, color);
    setBusy(false);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    setName("");
    setColor("slate");
    onCreated(result.folder);
  }

  return (
    <Dialog open={open} onClose={onClose} title="New section" description={`A section groups your ${noun}, like “Business” or “Music”.`}>
      <form onSubmit={submit} className="space-y-5">
        <label className="block">
          <span className="text-sm font-semibold text-ink">Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={FOLDER_NAME_MAX}
            required
            autoFocus
            placeholder="Business"
            className="ap-input mt-1.5 w-full"
          />
        </label>

        <fieldset>
          <legend className="text-sm font-semibold text-ink">Color</legend>
          <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Section color">
            {FOLDER_COLOR_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={color === key}
                aria-label={key}
                onClick={() => setColor(key)}
                className={cn(
                  "h-8 w-8 rounded-full border-2 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
                  color === key ? "scale-110 border-ink" : "border-transparent hover:scale-105",
                )}
                style={{ backgroundColor: FOLDER_COLORS[key] }}
              />
            ))}
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="rounded-ap border border-[#f3c9cb] bg-[#fdf0f0] px-3 py-2 text-sm text-brand-deep">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy || !name.trim()}>
            {busy ? "Creating…" : "Create section"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** The dashed "+ New section" tile, or a normal button, that opens the dialog and refreshes the page. */
export function NewSectionLauncher({ area, variant = "tile" }: { area: FolderArea; variant?: "tile" | "button" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      {variant === "tile" ? (
        <button type="button" onClick={() => setOpen(true)} className={ADD_BOX_CLASS}>
          <AddBoxContent icon={FolderSimplePlus} title="New section" body="Group things your way: Business, Music, Touring…" />
        </button>
      ) : (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          <FolderSimplePlus className="h-4 w-4" /> New section
        </Button>
      )}
      <NewSectionDialog
        area={area}
        open={open}
        onClose={() => setOpen(false)}
        onCreated={() => {
          setOpen(false);
          router.refresh();
        }}
      />
    </>
  );
}

/** One-click ideas for a first set of sections. Nothing is created until a chip is clicked. */
export function SuggestedSections({ area, existing, onCreated }: { area: FolderArea; existing: string[]; onCreated?: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const taken = new Set(existing.map((n) => n.toLowerCase()));
  const ideas = SUGGESTED_FOLDERS[area].filter((s) => !taken.has(s.name.toLowerCase()));
  if (!ideas.length) return null;

  async function add(name: string, color: FolderColor) {
    setBusy(name);
    setError("");
    const result = await createSection(area, name, color);
    setBusy(null);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    // Pages that load their own data pass onCreated; server pages just refresh.
    if (onCreated) onCreated();
    else router.refresh();
  }

  return (
    <div>
      <p className="text-sm font-semibold text-ink">{existing.length ? "More ideas" : "Start with a section"}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {ideas.map((s) => (
          <button
            key={s.name}
            type="button"
            onClick={() => add(s.name, s.color)}
            disabled={busy !== null}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-card px-3.5 text-sm font-semibold text-ink-soft transition-colors hover:border-ink hover:text-ink disabled:opacity-50"
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: FOLDER_COLORS[s.color] }} aria-hidden="true" />
            {busy === s.name ? "Adding…" : `+ ${s.name}`}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-brand-deep">
          {error}
        </p>
      )}
    </div>
  );
}
