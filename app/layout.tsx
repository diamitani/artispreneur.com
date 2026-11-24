import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import TrackBeacon from "@/components/TrackBeacon";
import AttributionCapture from "@/components/attribution/AttributionCapture";
import { RevenueCatProvider } from "@/components/billing/RevenueCatProvider";
import { PostHogProvider } from "@/lib/analytics/posthog-provider";
import "./globals.css";

/* Artispreneur Design System: Playfair Display for prestige brand headings, Plus Jakarta Sans for crisp modern UI. */
const sans = localFont({
  src: [{ path: "./fonts/PlusJakartaSans-variable.ttf", weight: "200 800", style: "normal" }],
  variable: "--font-sans",
  display: "swap",
});

const display = localFont({
  src: [
    { path: "./fonts/PlayfairDisplay-variable.ttf", weight: "400 900", style: "normal" },
    { path: "./fonts/PlayfairDisplay-italic-variable.ttf", weight: "400 900", style: "italic" },
  ],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Artispreneur · AI Operating System for Music Businesses",
    template: "%s | Artispreneur",
  },
  description:
    "Run your independent music career or label roster from one AI operating system. Contracts, EPKs, catalog splits, PRO registration, and 48+ music business skills. Free to start.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="laurel" className={`${sans.variable} ${display.variable}`}>
      <head>
        <Script src="https://www.googletagmanager.com/gtag/js?id=G-GE8HM4V772" strategy="afterInteractive" />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());

            gtag('config', 'G-GE8HM4V772');
          `}
        </Script>
        {process.env.NEXT_PUBLIC_HUBSPOT_PORTAL_ID ? (
          <Script
            id="hubspot-tracking"
            strategy="afterInteractive"
            src={`https://js.hs-scripts.com/${process.env.NEXT_PUBLIC_HUBSPOT_PORTAL_ID}.js`}
          />
        ) : null}
      </head>
      <body className="bg-bg font-sans text-ink antialiased">
        <a href="#main-content" className="skip-link">Skip to content</a>
        <PostHogProvider>
          <RevenueCatProvider>
            {children}
          </RevenueCatProvider>
        </PostHogProvider>
        <Analytics />
        <TrackBeacon />
        <AttributionCapture />
      </body>
    </html>
  );
}
