import type { MetadataRoute } from "next";

/* PWA manifest: the app is installable (standalone, task switcher icon,
 * splash from brand colors). start_url is the marketing home; signed-in
 * users land on their workspace from there. scope "/" so no page opens
 * outside the installed window. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Artispreneur - AI Operating System for Music Businesses",
    short_name: "Artispreneur",
    description:
      "Your AI agent team for the music business: releases, contracts, EPKs, royalties and more.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#c0272d",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
