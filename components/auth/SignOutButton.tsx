"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SignOut } from "@phosphor-icons/react";

/** Sign-out button for the workspace shell. */
export function SignOutButton({ email, iconOnly }: { email?: string; iconOnly?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/auth/signout", { method: "POST" });
    } catch {
      /* session already gone — still bounce to login */
    }
    router.push("/login");
    router.refresh();
  }

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={signOut}
        disabled={busy}
        title={email ? `Sign out (${email})` : "Sign out"}
        aria-label="Sign out"
        className="flex h-11 w-11 items-center justify-center rounded-ap text-ink-soft transition hover:bg-bg-muted hover:text-brand disabled:opacity-60"
      >
        <SignOut className="h-5 w-5" />
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {email && (
        <span className="hidden text-xs text-ink-faint sm:block" title={email}>
          {email}
        </span>
      )}
      <button
        type="button"
        onClick={signOut}
        disabled={busy}
        className="rounded-ap border border-line px-3 py-1.5 text-sm font-medium text-ink-soft transition-colors hover:border-brand hover:text-brand disabled:opacity-60"
      >
        {busy ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}
