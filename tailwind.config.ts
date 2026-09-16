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
        line: "var(--ap-line)",
        card: "var(--ap-card)",
      },
      fontFamily: {
        display: ["var(--font-display)", "ui-sans-serif", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: {
        ap: "var(--ap-radius)",
      },
      boxShadow: {
        ap: "var(--ap-shadow)",
      },
    },
  },
  plugins: [],
};
export default config;
