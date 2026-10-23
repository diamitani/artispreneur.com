import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import TrackBeacon from "@/components/TrackBeacon";
import AttributionCapture from "@/components/attribution/AttributionCapture";
import { RevenueCatProvider } from "@/components/billing/RevenueCatProvider";
import { PostHogProvider } from "@/lib/analytics/posthog-provider";
import "./globals.css";

/* Design System v2 ("Laurel"): Playfair Display for display, Inter for UI. */
const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const display = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700", "800"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Artispreneur — Organize and grow your music career",
    template: "%s | Artispreneur",
  },
  description:
    "Keep your contracts, press kit and contacts in one place. Get help with everyday music-business tasks, learn what you need to know, and find the right people. Free to start.",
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
      </head>
      <body className="font-sans">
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
