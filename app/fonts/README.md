# Self-hosted application fonts

Original, unmodified Google Fonts variable TTF files, distributed under the included SIL Open Font License files. Used by next/font/local so production and preview builds do not depend on fetching and parsing Google Fonts CSS.

- Geist normal, weight range 100-900 (Ledgerly-style restyle, 2026-12-03). Now the only font loaded in app/layout.tsx; it drives both --font-sans and the display headings. Source: https://github.com/vercel/geist-font (OFL in Geist-OFL.txt).
- Plus Jakarta Sans normal, weight range 200-800. Source: https://github.com/google/fonts/tree/main/ofl/plusjakartasans
- Playfair Display normal and italic, weight range 400-900. Source: https://github.com/google/fonts/tree/main/ofl/playfairdisplay

The Plus Jakarta Sans and Playfair Display files are kept in the repo but are no longer loaded by the layout. Existing CSS variable names and display: swap are preserved.
