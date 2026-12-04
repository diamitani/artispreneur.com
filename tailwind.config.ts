import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "var(--ap-bg)",
        elevated: "var(--ap-bg-elevated)",
        muted: "var(--ap-bg-muted)",
        ink: "var(--ap-ink)",
        "ink-soft": "var(--ap-ink-soft)",
        "ink-faint": "var(--ap-ink-faint)",
        brand: "var(--ap-brand)",
        "brand-deep": "var(--ap-brand-deep)",
        gold: "var(--ap-gold)",
        "gold-soft": "var(--ap-gold-soft)",
        "gold-ink": "var(--ap-gold-ink)",
        "on-brand": "var(--ap-on-brand)",
        parchment: "var(--ap-bg-muted)",
        success: "var(--ap-success)",
        warn: "var(--ap-warn)",
        danger: "var(--ap-danger)",
        line: "var(--ap-line)",
        card: "var(--ap-card)",
      },
      fontFamily: {
        display: ["var(--font-sans)", "Geist", "Inter", "Arial", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["var(--font-sans)", "Geist", "Inter", "Arial", "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "Geist", "Inter", "Arial", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: {
        ap: "var(--ap-radius)",
      },
      backgroundImage: {
        "brand-gradient": "var(--ap-brand-gradient)",
      },
      boxShadow: {
        ap: "var(--ap-shadow)",
        "ap-lg": "var(--ap-shadow-lg)",
        "ap-xl": "var(--ap-shadow-xl)",
        "ap-brand": "var(--ap-shadow-brand)",
      },
    },
  },
  plugins: [],
};
export default config;
