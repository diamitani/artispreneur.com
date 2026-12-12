import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import TrackBeacon from "@/components/TrackBeacon";
import AttributionCapture from "@/components/attribution/AttributionCapture";
import { PostHogProvider } from "@/lib/analytics/posthog-provider";
import { DEFAULT_OG_IMAGE, ROOT_METADATA, SITE_NAME, SITE_URL } from "@/lib/seo/site";
import "./globals.css";

/* Ledgerly-style design system: Geist for UI/body, Playfair Display kept as the Artispreneur brand display face (wordmark, headlines). */
const sans = localFont({
  src: [{ path: "./fonts/Geist-variable.ttf", weight: "100 900", style: "normal" }],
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
  ...ROOT_METADATA,
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Artispreneur" },
};

/* Mobile Safari keeps the layout viewport at full height when the keyboard
 * opens, which pans the chat page and floats the composer over messages.
 * resizes-content shrinks the layout viewport with the keyboard instead, so
 * the chat composer stays pinned above it with no overlap. */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
  themeColor: "#c0272d",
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
          {children}
        </PostHogProvider>
        <Analytics />
        <TrackBeacon />
        <AttributionCapture />
              <script defer src="https://diamitani-ops.vercel.app/beacon.js" data-site="artispreneur"></script>
    </body>
    </html>
  );
}
