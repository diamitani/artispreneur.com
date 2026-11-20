"use client";

import { useEffect } from "react";

/** Keep shelf category links usable without introducing another app state. */
export function MusicHomeInteractions() {
  useEffect(() => {
    function openCategory(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>('.music-home a[href^="#category-"]');
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = document.getElementById(link.hash.slice(1));
      if (target instanceof HTMLDetailsElement) target.open = true;
    }
    document.addEventListener("click", openCategory);
    return () => document.removeEventListener("click", openCategory);
  }, []);
  return null;
}
