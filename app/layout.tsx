import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import { RevenueCatProvider } from "@/components/billing/RevenueCatProvider";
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
      <body className={sans.variable}>
        <RevenueCatProvider>
          {children}
        </RevenueCatProvider>
      </body>
    </html>
  );
}
