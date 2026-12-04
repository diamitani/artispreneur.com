# Self-hosted application fonts

Original, unmodified Google Fonts variable TTF files, distributed under the included SIL Open Font License files. Used by next/font/local so production and preview builds do not depend on fetching and parsing Google Fonts CSS.

- Geist normal, weight range 100-900 (Ledgerly-style restyle, 2026-12-03). Loaded in app/layout.tsx as --font-sans (UI/body). Source: https://github.com/vercel/geist-font (OFL in Geist-OFL.txt).
- Plus Jakarta Sans normal, weight range 200-800. Source: https://github.com/google/fonts/tree/main/ofl/plusjakartasans
- Playfair Display normal and italic, weight range 400-900. Source: https://github.com/google/fonts/tree/main/ofl/playfairdisplay

Playfair Display stays loaded as --font-display (brand wordmark and headlines). Plus Jakarta Sans files are kept in the repo but are no longer loaded. Existing CSS variable names and display: swap are preserved.
