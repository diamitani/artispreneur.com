"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "@phosphor-icons/react";

/** Remove an installed tool from the workspace (with confirm), then refresh. */
export function RemoveToolButton({ slug, name }: { slug: string; name: string }) {
  const [pending, setPending] = useState(false);
  const router = useRouter();

  async function remove() {
    if (pending || !window.confirm(`Remove ${name} from your tools?`)) return;
    setPending(true);
    try {
      const res = await fetch("/api/tools/installations", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug }),
      });
      if (res.ok) router.refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={remove}
      disabled={pending}
      title={`Remove ${name}`}
      aria-label={`Remove ${name} from your tools`}
      className="shrink-0 rounded-lg p-1.5 text-ink-faint transition hover:bg-muted hover:text-red-600 disabled:opacity-50"
    >
      <X className="h-4 w-4" aria-hidden />
    </button>
  );
}
