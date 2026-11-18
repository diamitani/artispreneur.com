import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import TrackBeacon from "@/components/TrackBeacon";
import AttributionCapture from "@/components/attribution/AttributionCapture";
import { RevenueCatProvider } from "@/components/billing/RevenueCatProvider";
import { PostHogProvider } from "@/lib/analytics/posthog-provider";
import "./globals.css";

/* Artispreneur Design System: Playfair Display for prestige brand headings, Plus Jakarta Sans for crisp modern UI. */
const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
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
    default: "Artispreneur · AI Operating System for Music Businesses",
    template: "%s | Artispreneur",
  },
  description:
    "Run your independent music career or label roster from one AI operating system. Contracts, EPKs, catalog splits, PRO registration, and 48+ ROSTR skills. Free to start.",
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
