---
name: epk-generator
description: "Generate professional Electronic Press Kits (EPKs) for music artists. Creates production-quality HTML press kits with artist bio, streaming stats, discography, media embeds, social links, and contact information — then optionally converts to PDF. Use this skill whenever someone asks to create an EPK, press kit, media kit, one-sheet, booking package, or any promotional material for a musician, band, rapper, singer, DJ, or music artist. Triggers on: 'create an EPK', 'artist press kit', 'media kit for [artist]', 'make a one-sheet', 'booking EPK', 'brand partnership kit', 'artist profile page', 'press materials for [artist]'. ALWAYS use for music artist promotional material."
---

# EPK Generator Skill

## Purpose

Generate self-contained, production-quality HTML Electronic Press Kits from artist data. No framework dependencies, no branding, pure utility. Works standalone or embedded in any agent framework (Claude Code, Codex, OpenClaw, etc.).

An EPK is a professional promotional package combining bio, stats, discography, media embeds, and contact info into a single shareable artifact. This skill turns raw artist data into a polished, responsive HTML page ready for distribution, collaboration, or PDF export.

## The Pipeline

### 1. COLLECT

Gather artist data from any source:
- **Freeform text**: "indie rock artist from Portland, 50k monthly listeners, just dropped album 'Neon'"
- **Structured JSON**: Use `examples/sample-input.json` format
- **Conversational**: Ask clarifying questions as needed

**Minimum viable data**:
- Artist name
- Genre
- Short bio (2-3 sentences)

**Complete data** (enriches quality):
- Spotify monthly listeners, total streams
- YouTube subscribers, video IDs
- Instagram, Twitter, TikTok handles
- Discography (albums, release dates, track counts)
- Key collaborators
- Career milestones / timeline events
- Contact email / booking info
- Media links (YouTube video IDs, press quotes)
- Photo URL (or gradient fallback)

### 2. VERIFY

Search the web to validate stats. **NEVER hallucinate numbers.**

Key data points to verify:
- Spotify monthly listeners (search "artist name spotify")
- YouTube subscribers (check channel)
- Total streams / chart positions (use artist site or Billboard)
- RIAA certifications
- Album release dates and track counts
- Collaborator names and credits
- Social media handle counts

If a stat cannot be verified:
- Omit it from the EPK
- Note in comments that it requires verification
- Ask user for confirmation before using unverified numbers

### 3. WRITE

AI-generate polished content from raw data:

**Professional bio** (3 paragraphs, third person):
- Para 1: Who they are + genre hook
- Para 2: Key achievements, milestones, collaborations
- Para 3: Current status, upcoming projects, artistic vision

**One-line hero tagline**: Compelling descriptor (e.g., "Genre-blending producer redefining modern pop")

**Career timeline milestones**: 5-8 key events with dates (debut EP, first collab, chart entry, award, label deal, etc.)

**Value propositions** (for brand EPKs): Why brands should partner (reach, engagement, audience alignment)

### 4. BUILD

Generate self-contained HTML using:
- **Design system** in `references/tokens.md` (CSS variables, component specs)
- **Base template** in `references/base-template.html` (all sections + placeholders)

Replace all `{{PLACEHOLDER}}` tokens with real data. Ensure:
- All data is verified
- All embeds use correct URLs
- Mobile-responsive at 768px and 480px breakpoints
- Images load or have fallback gradients
- Zero remaining `{{...}}` placeholders in output

### 5. EXPORT

- **Save HTML**: Write to file, ready to share/email/embed
- **Optional PDF**: Use `scripts/html-to-pdf.sh` to convert to PDF
- **Verification**: Confirm all placeholders replaced, all images load, responsive on mobile

## Design System

Located in `references/tokens.md` and implemented in base template.

**Aesthetic**: Dark luxury with customizable accent color.

**Color Palette**:
- Background: `#050505` (near-black)
- Text primary: `#EDE9E0` (warm off-white)
- Accent: Customizable (default `#FFD700` gold, can override per artist)
- Surfaces: `#1A1A1A`, `#2D2D2D`, `#3F3F3F` (progressively lighter grays)
- Muted text: `#A0A0A0`
- Light gray: `#F5F5F5` (for contrast text)

**Typography**:
- **Bebas Neue** (400): Display, headings, all-caps accents
- **DM Sans** (400, 500, 600): Body text, labels, UI
- **Cormorant Garamond** (400 italic): Taglines, quotes, accent text

**Visual Effects**:
- Grain texture overlay using SVG `<feTurbulence>` (0.035 opacity, subtle stepped animation)
- Subtle rounded corners (8-16px on cards)
- Box shadow elevation for depth
- Linear gradients for fallback backgrounds

**Layout**:
- **Desktop** (1024px+): Multi-column layouts, full sidebars
- **Tablet** (768px-1023px): 2-3 column grids, collapsed nav
- **Mobile** (480px-767px): Single column, hidden sidebars, stacked nav
- **Small mobile** (<480px): Full-width, minimal spacing

**Components**:
- Fixed navigation header with logo/name
- Scrolling ticker marquee (upcoming events / news)
- Full-viewport hero section with YouTube thumbnail background
- 4-column stats bento grid (responsive to 2-col at tablet, 1-col at mobile)
- 2-column bio + photo section
- 16:9 YouTube video embed with fallback
- Spotify embed iframe
- Discography card grid (4 cols → 2 cols → 1 col)
- Vertical timeline (milestones)
- Collaborator tags
- Social media card links
- CTA button with mailto link
- Footer with copyright + links

**No external dependencies** except Google Fonts CDN for typefaces.

## Placeholder Tokens

See `references/tokens.md` for complete reference. Common tokens:

- `{{ARTIST_NAME}}`
- `{{ARTIST_NAME_LOWERCASE}}`
- `{{GENRE}}`
- `{{TAGLINE}}`
- `{{BIO_PARAGRAPH_1}}`, `{{BIO_PARAGRAPH_2}}`, `{{BIO_PARAGRAPH_3}}`
- `{{SPOTIFY_MONTHLY_LISTENERS}}`
- `{{YOUTUBE_SUBSCRIBERS}}`
- `{{TOTAL_STREAMS}}`
- `{{PHOTO_URL}}`
- `{{ACCENT_COLOR}}`
- `{{HERO_VIDEO_ID}}`
- Repeating sections: `{{DISCOGRAPHY_CARDS}}`, `{{TIMELINE_ITEMS}}`, `{{COLLABORATORS}}`, `{{SOCIAL_LINKS}}`

Full list with data types and examples in `references/tokens.md`.

## Quality Gates

Before finalizing output, verify:

- [ ] Zero remaining `{{...}}` placeholders in HTML
- [ ] All statistics web-verified (or marked as "To be verified")
- [ ] All YouTube video IDs are correct and loadable
- [ ] All social media links are valid
- [ ] All image URLs resolve or have gradient fallbacks
- [ ] Mobile responsive: test at 480px, 768px, 1024px widths
- [ ] No console errors in browser
- [ ] All fonts load from Google Fonts CDN
- [ ] CTA button mailto link is correct
- [ ] Grain texture renders without excessive CPU use
- [ ] All colors meet WCAG AA contrast (4.5:1 for text)

## File Structure

```
epk-generator-skill/
├── SKILL.md                    (this file)
├── references/
│   ├── tokens.md              (CSS vars, placeholders, design tokens)
│   └── base-template.html     (complete HTML template)
├── scripts/
│   ├── html-to-pdf.sh         (Puppeteer-based PDF export)
│   └── generate-epk.js        (Node.js template renderer)
└── examples/
    └── sample-input.json      (example artist data)
```

## Usage

### As a Claude Code Skill

1. Trigger when user asks for EPK, press kit, media kit, one-sheet, booking package, or artist promotional material
2. Run the COLLECT phase (gather artist data)
3. Run the VERIFY phase (validate stats via web search)
4. Run the WRITE phase (generate polished content)
5. Call `scripts/generate-epk.js` to build HTML
6. Output completed EPK and optionally convert to PDF

### As Standalone

```bash
# Assuming Node.js and Puppeteer installed
node scripts/generate-epk.js \
  --input examples/artist-data.json \
  --output my-artist-epk.html \
  --template general

# Convert to PDF
bash scripts/html-to-pdf.sh my-artist-epk.html my-artist-epk.pdf
```

### Customization

Change accent color, fonts, or layout by:
- Edit `references/tokens.md` to redefine CSS variables
- Override placeholder values in `--input` JSON
- Add/remove sections in base template (marked by HTML comments)

## Notes

- **No branding**: This is a generic utility. Add customer/partner branding only if explicitly requested.
- **Framework-agnostic**: Works in Claude Code, embedded in chatbots, run via CLI, or integrated into web apps.
- **Verified data only**: Always search the web to validate stats. Never guess numbers.
- **Responsive by default**: Template is mobile-first and tested at all breakpoints.
- **Accessible**: Follows WCAG 2.1 AA standards, semantic HTML, proper contrast ratios.
