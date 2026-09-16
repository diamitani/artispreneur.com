import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";

const sans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Artispreneur — Art Means Business",
    template: "%s | Artispreneur",
  },
  description:
    "Learn everything the industry never taught you. Academy, industry directory, and AI-powered artist development services for independent artists who mean business.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="signal">
      <body className={sans.variable}>{children}</body>
    </html>
  );
}
