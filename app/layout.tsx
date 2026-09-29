import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { RevenueCatProvider } from "@/components/billing/RevenueCatProvider";
import { PostHogProvider } from "@/lib/analytics/posthog-provider";
import "./globals.css";

const sans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Artispreneur — The Music Business Operating System",
    template: "%s | Artispreneur",
  },
  description:
    "The music business operating system for artists, managers, and labels. AI-powered catalog management, automated split sheets, royalty tracking, 138k+ industry directory, and academy.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="signal">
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
      <body className={sans.variable}>
        <a href="#main-content" className="skip-link">Skip to content</a>
        <PostHogProvider>
          <RevenueCatProvider>
            {children}
          </RevenueCatProvider>
        </PostHogProvider>
        <Analytics />
      </body>
    </html>
  );
}
