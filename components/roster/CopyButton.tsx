"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "blocked">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
      setTimeout(() => setState("idle"), 2000);
    } catch {
      setState("blocked");
    }
  }
  return (
    <span className="inline-flex min-w-0 flex-col items-start gap-2">
      <Button variant="secondary" size="sm" onClick={copy}>{state === "copied" ? "Copied" : label}</Button>
      {/* Some browsers block copying: show the text so it can be selected by hand. */}
      {state === "blocked" && <span role="alert" className="select-all break-words text-xs text-ink-soft">{text}</span>}
    </span>
  );
}
