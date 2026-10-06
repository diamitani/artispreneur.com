"use client";

import { useEffect, useState } from "react";

/**
 * Hosts a published EPK kit and passes the page's #hash (#general, #booking,
 * #media, #brand) into it, so a link like /epk/pat-dia#booking opens that view.
 */
export default function EpkFrame({ src, title }: { src: string; title: string }) {
  const [hash, setHash] = useState("");

  useEffect(() => {
    const read = () => setHash(window.location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  return (
    <iframe
      src={`${src}${hash}`}
      title={title}
      className="fixed inset-0 h-screen w-screen border-0"
      sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
    />
  );
}
