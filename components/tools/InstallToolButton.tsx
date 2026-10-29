"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, SpinnerGap } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

interface InstallToolButtonProps {
  slug: string;
  initialInstalled: boolean;
  /** "detail" is the service-page sticky card; "card" fits marketplace tiles. */
  variant?: "detail" | "card";
  onChange?: (installed: boolean) => void;
}

/**
 * Arm the member's workspace with a tool (or remove it). Talks to
 * /api/tools/installations. Honest states only: a 401 sends the member to
 * sign in, a 503 (workspace table pending) says installs aren't active yet,
 * anything else says the update failed. Never fakes a successful install.
 */
export function InstallToolButton({ slug, initialInstalled, variant = "card", onChange }: InstallToolButtonProps) {
  const [installed, setInstalled] = useState(initialInstalled);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function toggle() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/tools/installations", {
        method: installed ? "DELETE" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      if (res.status === 503) {
        setError("Tool installs aren't active yet — setup is still finishing.");
        return;
      }
      if (!res.ok) {
        setError("Couldn't update your tools. Try again.");
        return;
      }
      const next = !installed;
      setInstalled(next);
      onChange?.(next);
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Try again.");
    } finally {
      setPending(false);
    }
  }

  const base =
    variant === "detail"
      ? "w-full justify-center rounded-ap px-6 py-3 text-sm font-semibold"
      : "rounded-ap px-3 py-1.5 text-xs font-semibold";

  return (
    <span className={cn(variant === "detail" && "block w-full")}>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={installed}
        className={cn(
          base,
          "inline-flex items-center gap-1.5 transition disabled:opacity-60",
          installed
            ? "border border-emerald-300 bg-emerald-50 text-emerald-700 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
            : "border border-line text-ink hover:border-brand hover:text-brand",
        )}
      >
        {pending ? (
          <SpinnerGap className="h-3.5 w-3.5 animate-spin" aria-hidden />
        ) : installed ? (
          <Check className="h-3.5 w-3.5" weight="bold" aria-hidden />
        ) : (
          <Plus className="h-3.5 w-3.5" weight="bold" aria-hidden />
        )}
        {installed ? "In your workspace" : "Add to my workspace"}
      </button>
      {error && (
        <span className="mt-1.5 block text-xs text-red-600" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
