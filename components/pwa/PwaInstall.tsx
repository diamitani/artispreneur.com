"use client";

import { useEffect, useState } from "react";

declare global {
  interface WindowEventMap {
    beforeinstallprompt: Event & { prompt: () => Promise<void> };
  }
}

/** Registers the service worker (production only) and, where the browser
 * allows, offers an Install button. iOS Safari has no beforeinstallprompt,
 * so there it shows the Add to Home Screen path instead. Dismissal sticks
 * for 30 days. */
export default function PwaInstall() {
  const [deferred, setDeferred] = useState<(Event & { prompt: () => Promise<void> }) | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const dismissedAt = Number(localStorage.getItem("ap_pwa_dismissed") ?? 0);
    if (Date.now() - dismissedAt < 30 * 24 * 60 * 60 * 1000) return;
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator as unknown as { standalone?: boolean }).standalone;
    setIsIos(ios);
    const onPrompt = (e: WindowEventMap["beforeinstallprompt"]) => {
      e.preventDefault();
      setDeferred(e);
      setHidden(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    if (ios) setHidden(false);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (hidden) return null;
  return (
    <div className="fixed bottom-4 left-4 z-40 max-w-xs rounded-xl border border-[color:var(--hv-line)] bg-white p-3 text-sm shadow-lg">
      <p className="font-semibold text-[color:var(--hv-ink)]">Install Artispreneur</p>
      {isIos ? (
        <p className="mt-1 text-xs text-[color:var(--hv-ink-soft)]">
          Tap the Share button in Safari, then &quot;Add to Home Screen&quot;.
        </p>
      ) : (
        <button
          className="mt-2 rounded-full bg-black px-4 py-1.5 text-xs font-semibold text-white"
          onClick={async () => {
            await deferred?.prompt();
            setHidden(true);
          }}
        >
          Install the app
        </button>
      )}
      <button
        aria-label="Dismiss install prompt"
        className="absolute right-2 top-2 text-[color:var(--hv-ink-soft)]"
        onClick={() => {
          localStorage.setItem("ap_pwa_dismissed", String(Date.now()));
          setHidden(true);
        }}
      >
        ×
      </button>
    </div>
  );
}
