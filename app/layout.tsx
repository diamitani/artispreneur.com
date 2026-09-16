import type { Metadata } from "next";
import { Playfair_Display, DM_Sans } from "next/font/google";
import "./globals.css";

const display = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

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
    <html lang="en" data-theme="editorial">
      <body className={`${display.variable} ${sans.variable}`}>{children}</body>
    </html>
  );
}
