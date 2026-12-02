"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PencilSimple, Trash } from "@phosphor-icons/react";
import Dialog from "@/components/library/Dialog";
import { Button } from "@/components/ui/button";
import { FOLDER_COLORS, FOLDER_COLOR_KEYS, FOLDER_NAME_MAX, type FolderColor } from "@/lib/folders/shared";
import { cn } from "@/lib/utils";

async function readError(res: Response | null, fallback: string): Promise<string> {
  const body = (await res?.json().catch(() => null)) as { error?: string } | null;
  return body?.error ?? fallback;
}

/** Rename, recolor or delete the section a page is showing. Deleting keeps everything inside it. */
export function SectionHeaderActions({
  id,
  name,
  color,
  noun,
  backHref,
}: {
  id: string;
  name: string;
  color: FolderColor;
  /** "contracts" or "files": used in the confirmation text. */
  noun: string;
  /** Where to go after the section is deleted. */
  backHref: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draftName, setDraftName] = useState(name);
  const [draftColor, setDraftColor] = useState<FolderColor>(color);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [error, setError] = useState("");

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy("save");
    setError("");
    const res = await fetch(`/api/folders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: draftName, color: draftColor }),
    }).catch(() => null);
    setBusy(null);
    if (!res?.ok) {
      setError(await readError(res, "Couldn't save. Try again."));
      return;
    }
    setOpen(false);
    router.refresh();
  }

  async function remove() {
    if (!window.confirm(`Delete the “${name}” section? Your ${noun} inside it are kept and move to Unfiled.`)) return;
    setBusy("delete");
    setError("");
    const res = await fetch(`/api/folders/${id}`, { method: "DELETE" }).catch(() => null);
    setBusy(null);
    if (!res?.ok) {
      setError(await readError(res, "Couldn't delete the section. Try again."));
      return;
    }
    router.push(backHref);
    router.refresh();
  }

  return (
    <>
      <Button
        variant="secondary"
        onClick={() => {
          setDraftName(name);
          setDraftColor(color);
          setError("");
          setOpen(true);
        }}
      >
        <PencilSimple className="h-4 w-4" /> Edit section
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Edit section" description={`Your ${noun} stay put when you rename or recolor it.`}>
        <form onSubmit={save} className="space-y-5">
          <label className="block">
            <span className="text-sm font-semibold text-ink">Name</span>
            <input value={draftName} onChange={(e) => setDraftName(e.target.value)} maxLength={FOLDER_NAME_MAX} required className="ap-input mt-1.5 w-full" />
          </label>
          <fieldset>
            <legend className="text-sm font-semibold text-ink">Color</legend>
            <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Section color">
              {FOLDER_COLOR_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={draftColor === key}
                  aria-label={key}
                  onClick={() => setDraftColor(key)}
                  className={cn(
                    "h-8 w-8 rounded-full border-2 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2",
                    draftColor === key ? "scale-110 border-ink" : "border-transparent hover:scale-105",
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="ghost" onClick={remove} disabled={busy !== null} className="text-brand-deep">
              <Trash className="h-4 w-4" /> {busy === "delete" ? "Deleting…" : "Delete section"}
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy !== null || !draftName.trim()}>
                {busy === "save" ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </form>
      </Dialog>
    </>
  );
}
