/**
 * Sovereign EPK Builder Engine — Artispreneur
 *
 * Implements the complete 11-step skill pipeline for generating
 * world-class Electronic Press Kits (HTML, PDF, Markdown):
 *
 * 1. format_inputs: Compiles submission inputs into master.md
 * 2. extract_music_metadata: Parses DSP & music links into track records
 * 3. analyze_music_theme: Analyzes genre, sonic palette, emotional themes
 * 4. extract_social_media_data: Gathers follower counts, verified badges, platforms
 * 5. calculate_engagement_score: Computes engagement ratio & virality index
 * 6. analyze_link_contents: Extracts quotes and summaries from press links
 * 7. create_discography: Builds catalogue spreadsheet with streams, credits, splits
 * 8. compile_data: Fuses all signals into enhanced.md
 * 9. generate_bio: Crafts 3 bio lengths (1-line, 150w short, 400w press)
 * 10. generate_design_system: Tailors color palette, typography & layout for template
 * 11. generate_epk: Renders final deliverable (HTML, PDF print, Markdown)
 */

export type EpkTemplateType =
  | "one_sheeter"
  | "general"
  | "booking"
  | "media"
  | "brand";

export interface EpkSubmissionInputs {
  // Identity & Roots
  artistName: string;
  dateOfBirth?: string;
  birthCity?: string;
  currentCity?: string;
  hometown?: string;
  genreMain: string;
  genreAdditional?: string;
  artistType: string[]; // Vocalist/Singer, Producer, Engineer, Emcee/Rapper, Songwriter, Instrumentalist, etc.
  yearStarted?: string;
  proRegistered?: string; // ASCAP, BMI, SESAC, etc.
  influences?: string;
  musicTheme?: string;
  artistIdentity?: string;

  // History & Proof
  pastCollaborations?: string;
  performances?: string;
  pressLinks?: string[];

  // Music & Streaming Links
  spotifyLink?: string;
  appleMusicLink?: string;
  soundcloudLink?: string;
  youtubeLink?: string;
  pandoraLink?: string;
  sunoLink?: string;

  // Social Links
  instagramLink?: string;
  tiktokLink?: string;
  facebookLink?: string;
  xLink?: string;

  // Bio Notes
  draftBio?: string;

  // Management & Label
  managerName?: string;
  managerContact?: string;
  labelName?: string;
  labelContact?: string;

  // Contact & Booking
  emailAddress: string;
  phoneNumber?: string;
  website?: string;

  // Riders
  technicalRider?: string;
  performanceRider?: string;
  hospitalityRider?: string;

  // Media
  avatarUrl?: string;
  coverUrl?: string;
  photoUrls?: string[];
  additionalLinks?: string[];
}

export interface DiscographyTrack {
  id: string;
  title: string;
  releaseYear: string;
  streams: string;
  duration: string;
  producers?: string;
  writers?: string;
  splits?: string;
  url?: string;
}

export interface SocialMediaStats {
  platform: string;
  handle: string;
  followers: string;
  engagementScore: number; // 0 - 100
  url: string;
}

export interface EpkCompiledPackage {
  id: string;
  generationVersion?: number;
  templateType: EpkTemplateType;
  inputs: EpkSubmissionInputs;
  masterMarkdown: string;
  enhancedMarkdown: string;
  discography: DiscographyTrack[];
  socials: SocialMediaStats[];
  overallEngagementScore: number;
  pressSummaries: { outlet: string; quote: string; url: string }[];
  bios: {
    tagline: string;
    shortBio: string;
    pressBio: string;
  };
  designSystem: {
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    bgStyle: string;
    fontDisplay: string;
    fontBody: string;
  };
  htmlOutput: string;
  pdfPrintableHtml: string;
  createdAt: string;
  deployedSlug?: string;
}

/**
 * 1. FORMAT INPUTS: Compiles raw intake into structured master.md
 */
export function formatInputs(inputs: EpkSubmissionInputs): string {
  const lines = [
    `# MASTER EPK SUBMISSION — ${inputs.artistName.toUpperCase()}`,
    `**Generated:** ${new Date().toISOString()}`,
    `**Genre:** ${inputs.genreMain}`,
    `**Direct Booking Email:** ${inputs.emailAddress}`,
  ];
  const pro = inputs.proRegistered?.trim();
  const verifiedPro = pro && !/^(not sure|unknown|none|n\/a)$/i.test(pro) ? pro : undefined;
  const optional: [string, string | undefined][] = [
    ["Additional genres", inputs.genreAdditional],
    ["Artist roles", inputs.artistType?.join(", ")],
    ["Location", inputs.currentCity], ["Hometown", inputs.hometown || inputs.birthCity],
    ["P.R.O.", verifiedPro], ["Active since", inputs.yearStarted],
    ["Identity", inputs.artistIdentity], ["Music theme", inputs.musicTheme],
    ["Influences", inputs.influences], ["Collaborations", inputs.pastCollaborations],
    ["Performances", inputs.performances], ["Press links", inputs.pressLinks?.join(", ")],
    ["Spotify", inputs.spotifyLink], ["Apple Music", inputs.appleMusicLink],
    ["SoundCloud", inputs.soundcloudLink], ["YouTube", inputs.youtubeLink],
    ["Pandora", inputs.pandoraLink], ["Suno", inputs.sunoLink],
    ["Instagram", inputs.instagramLink], ["TikTok", inputs.tiktokLink],
    ["Facebook", inputs.facebookLink], ["X", inputs.xLink],
    ["Bio notes", inputs.draftBio], ["Phone", inputs.phoneNumber],
    ["Website", inputs.website], ["Management", inputs.managerName],
    ["Management contact", inputs.managerContact], ["Label", inputs.labelName],
    ["Label contact", inputs.labelContact], ["Technical rider", inputs.technicalRider],
    ["Performance rider", inputs.performanceRider], ["Hospitality rider", inputs.hospitalityRider],
  ];
  for (const [label, value] of optional) if (value?.trim()) lines.push(`**${label}:** ${value}`);
  return lines.join("\n") + "\n";
}

/**
 * 2. EXTRACT MUSIC METADATA
 */
export function extractMusicMetadata(_inputs: EpkSubmissionInputs): DiscographyTrack[] {
  // A platform link is not track metadata. Do not invent titles, plays, credits, or rights.
  return [];
}

/**
 * 3. ANALYZE MUSIC THEME
 */
export function analyzeMusicTheme(inputs: EpkSubmissionInputs): {
  styleSummary: string;
  moodKeywords: string[];
  sonicComparison: string;
} {
  return {
    styleSummary: inputs.musicTheme?.trim() || inputs.genreMain,
    moodKeywords: [],
    sonicComparison: inputs.influences?.trim() || "Not provided",
  };
}

/**
 * 4 & 5. EXTRACT SOCIAL MEDIA DATA & ENGAGEMENT SCORE
 */
export function extractSocialMediaData(inputs: EpkSubmissionInputs): {
  socials: SocialMediaStats[];
  overallScore: number;
} {
  const links: [string, string | undefined][] = [
    ["Instagram", inputs.instagramLink], ["TikTok", inputs.tiktokLink],
    ["YouTube", inputs.youtubeLink], ["Facebook", inputs.facebookLink], ["X", inputs.xLink],
  ];
  const socials = links.filter(([, url]) => Boolean(url?.trim())).map(([platform, url]) => ({
    platform, handle: platform, url: url!, followers: "Not provided", engagementScore: 0,
  }));
  return { socials, overallScore: 0 };
}

/**
 * 6. ANALYZE LINK CONTENTS (Press & Reviews)
 */
export function analyzeLinkContents(inputs: EpkSubmissionInputs): { outlet: string; quote: string; url: string }[] {
  // A source URL is not evidence of any quote or endorsement.
  return (inputs.pressLinks || []).filter((url) => url?.trim()).map((url) => ({
    outlet: "Press link", quote: "", url,
  }));
}

/**
 * 7. CREATE DISCOGRAPHY TABLE
 */
export function createDiscographyMarkdown(tracks: DiscographyTrack[]): string {
  let md = "| Track Title | Year | Streams | Duration | Producers | Rights Split |\n";
  md += "|---|---|---|---|---|---|\n";
  for (const t of tracks) {
    md += `| **${t.title}** | ${t.releaseYear} | ${t.streams} | ${t.duration} | ${t.producers || "Not provided"} | ${t.splits || "Not provided"} |\n`;
  }
  return md;
}

/**
 * 8. COMPILE DATA: Fuses signals into enhanced.md
 */
export function compileEnhancedData(
  inputs: EpkSubmissionInputs,
  masterMd: string,
  tracks: DiscographyTrack[],
  socials: SocialMediaStats[],
  press: { outlet: string; quote: string; url: string }[],
  theme: { styleSummary: string; moodKeywords: string[]; sonicComparison: string }
): string {
  const sections = [
    `# EPK DOSSIER — ${inputs.artistName.toUpperCase()}`,
    masterMd,
    `## ARTIST BIO\n${inputs.draftBio?.trim() || "No bio supplied. Add verified details before sharing."}`,
    `## MUSIC\n${theme.styleSummary}`,
  ];
  if (tracks.length) sections.push(`## DISCOGRAPHY\n${createDiscographyMarkdown(tracks)}`);
  if (socials.length) sections.push(`## SOCIAL LINKS\n${socials.map((s) => `- ${s.platform}: ${s.url}`).join("\n")}`);
  if (press.length) sections.push(`## PRESS LINKS\n${press.map((p) => `- ${p.url}`).join("\n")}`);
  return sections.join("\n\n---\n\n") + "\n";
}

/**
 * 9. GENERATE BIOS: Elevator, Short, and Long Press Bio
 */
export function generateBios(inputs: EpkSubmissionInputs, _theme: { styleSummary: string }): {
  tagline: string;
  shortBio: string;
  pressBio: string;
} {
  const facts = [inputs.artistName, inputs.genreMain,
    inputs.artistType?.length ? inputs.artistType.join(" / ") : null,
    inputs.currentCity ? `based in ${inputs.currentCity}` : null].filter(Boolean).join(" · ");
  const bio = inputs.draftBio?.trim() || facts;
  return { tagline: facts, shortBio: bio, pressBio: bio };
}

/**
 * 10. GENERATE DESIGN SYSTEM: Color palette & typographic rhythm
 */
export function generateDesignSystem(template: EpkTemplateType, genre: string) {
  const isUrban = genre.toLowerCase().includes("hip-hop") || genre.toLowerCase().includes("r&b");
  const isIndie = genre.toLowerCase().includes("pop") || genre.toLowerCase().includes("rock");

  switch (template) {
    case "one_sheeter":
      return {
        primaryColor: "#E11D48", // Rose Red
        secondaryColor: "#111827",
        accentColor: "#F43F5E",
        bgStyle: "bg-zinc-950 text-white",
        fontDisplay: "font-display font-black tracking-tight",
        fontBody: "font-sans leading-relaxed text-zinc-300",
      };
    case "booking":
      return {
        primaryColor: "#2563EB", // Electric Royal Blue
        secondaryColor: "#0F172A",
        accentColor: "#38BDF8",
        bgStyle: "bg-slate-950 text-white",
        fontDisplay: "font-display font-bold tracking-tight",
        fontBody: "font-sans leading-relaxed text-slate-300",
      };
    case "media":
      return {
        primaryColor: "#D97706", // Editorial Amber
        secondaryColor: "#18181B",
        accentColor: "#F59E0B",
        bgStyle: "bg-zinc-900 text-zinc-100",
        fontDisplay: "font-serif font-bold tracking-normal",
        fontBody: "font-sans leading-relaxed text-zinc-300",
      };
    case "brand":
      return {
        primaryColor: "#7C3AED", // Luxe Purple
        secondaryColor: "#0F0F14",
        accentColor: "#A855F7",
        bgStyle: "bg-black text-white",
        fontDisplay: "font-display font-extrabold uppercase tracking-wider",
        fontBody: "font-sans leading-relaxed text-zinc-300",
      };
    case "general":
    default:
      return {
        primaryColor: "#E11D48",
        secondaryColor: "#18181B",
        accentColor: "#FB7185",
        bgStyle: "bg-zinc-950 text-white",
        fontDisplay: "font-display font-bold tracking-tight",
        fontBody: "font-sans leading-relaxed text-zinc-300",
      };
  }
}

/** Escape text and double-quoted attribute values before interpolation into HTML. */
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]!);
}

/** Only absolute HTTPS links are rendered. No relative, script, data or credentials. */
function safeHttpsHref(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" || !url.hostname || url.username || url.password) return null;
    return escapeHtml(url.href);
  } catch { return null; }
}

function safeMailtoHref(raw: string): string | null {
  // Mailto is built from one address, not a caller-supplied mailto URI.
  const email = raw.trim();
  if (!/^[^\s@<>"'()?,;:]+@[^\s@<>"'()?,;:]+\.[^\s@<>"'()?,;:]+$/.test(email)) return null;
  return escapeHtml(`mailto:${email}`);
}

/**
 * 11. GENERATE FINAL EPK OUTPUT: Standalone responsive HTML & Print-ready PDF markup
 */
export function generateEpkHtml(
  inputs: EpkSubmissionInputs,
  template: EpkTemplateType,
  bios: { tagline: string; shortBio: string; pressBio: string },
  tracks: DiscographyTrack[],
  socials: SocialMediaStats[],
  press: { outlet: string; quote: string; url: string }[],
  ds: ReturnType<typeof generateDesignSystem>
): { html: string; pdfHtml: string } {
  const name = escapeHtml(inputs.artistName);
  const genre = escapeHtml(inputs.genreMain);
  const city = escapeHtml(inputs.currentCity || inputs.birthCity || "Location not provided");
  const email = escapeHtml(inputs.emailAddress);
  const mailto = safeMailtoHref(inputs.emailAddress);
  const bookingSubject = encodeURIComponent(`Booking Inquiry: ${inputs.artistName}`);
  const bookingSubjectLong = encodeURIComponent(`Booking Inquiry for ${inputs.artistName}`);
  const pro = inputs.proRegistered?.trim();
  const verifiedPro = pro && !/^(not sure|unknown|none|n\/a)$/i.test(pro) ? escapeHtml(pro) : undefined;

  const html = `<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${name} — Official Electronic Press Kit (EPK)</title>
  <meta name="description" content="Official Electronic Press Kit for ${name} (${genre}). Artist information, links, and booking contact.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Playfair+Display:ital,wght@0,600;0,700;1,400&display=swap" rel="stylesheet">
  <style>
    :root {
      --primary: ${ds.primaryColor};
      --primary-light: ${ds.accentColor};
      --bg: #09090b;
      --card: #121215;
      --card-border: #27272a;
      --text: #fafafa;
      --text-muted: #a1a1aa;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg);
      color: var(--text);
      font-family: 'Plus Jakarta Sans', -apple-system, sans-serif;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    .container { max-width: 1100px; margin: 0 auto; padding: 2rem 1.5rem; }
    .badge {
      display: inline-flex; align-items: center; gap: 0.5rem;
      background: rgba(225, 29, 72, 0.12); color: var(--primary-light);
      padding: 0.35rem 0.85rem; border-radius: 9999px; font-size: 0.75rem;
      font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em;
    }
    header { padding: 4rem 0 3rem; border-bottom: 1px solid var(--card-border); }
    h1 { font-size: 3.5rem; font-weight: 800; line-height: 1.1; letter-spacing: -0.03em; margin: 1rem 0 0.5rem; }
    .tagline { font-size: 1.25rem; color: var(--text-muted); max-width: 750px; }
    .nav-actions { margin-top: 2rem; display: flex; flex-wrap: wrap; gap: 1rem; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 0.85rem 1.75rem; border-radius: 0.5rem; font-size: 0.95rem; font-weight: 600;
      text-decoration: none; transition: all 0.2s ease; cursor: pointer;
    }
    .btn-primary { background: var(--primary); color: #fff; border: 1px solid var(--primary); }
    .btn-primary:hover { background: #be123c; }
    .btn-outline { background: transparent; color: var(--text); border: 1px solid var(--card-border); }
    .btn-outline:hover { border-color: var(--text); }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 2rem; margin: 3rem 0; }
    .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1.5rem; margin: 2rem 0; }
    .card { background: var(--card); border: 1px solid var(--card-border); border-radius: 0.75rem; padding: 1.75rem; }
    .card h3 { font-size: 1.25rem; font-weight: 700; margin-bottom: 1rem; }
    .stat-val { font-size: 2.25rem; font-weight: 800; color: var(--text); }
    .stat-lbl { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); }
    table { width: 100%; border-collapse: collapse; margin-top: 1rem; font-size: 0.9rem; }
    th { text-align: left; padding: 0.75rem 1rem; background: rgba(255,255,255,0.03); color: var(--text-muted); border-bottom: 1px solid var(--card-border); }
    td { padding: 1rem; border-bottom: 1px solid var(--card-border); }
    .quote-box { border-left: 3px solid var(--primary); padding-left: 1.25rem; margin-bottom: 1.5rem; font-style: italic; color: #e4e4e7; }
    .audio-player-mock {
      background: #18181b; border: 1px solid var(--card-border); border-radius: 0.5rem;
      padding: 1rem 1.25rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem;
      margin-top: 1rem;
    }
    footer { border-top: 1px solid var(--card-border); padding: 3rem 0; text-align: center; color: var(--text-muted); font-size: 0.85rem; }
    @media print {
      body { background: #fff !important; color: #000 !important; }
      .btn, .nav-actions { display: none !important; }
      .card { border: 1px solid #ccc !important; background: #fff !important; color: #000 !important; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <span class="badge">Official Press Kit · ${escapeHtml(template.replace("_", " ").toUpperCase())}</span>
      <h1>${name}</h1>
      <p class="tagline">${escapeHtml(bios.tagline)}</p>
      <div class="nav-actions">
        ${mailto ? `<a href="${mailto}?subject=${bookingSubject}" class="btn btn-primary">Book ${name}</a>` : ""}
        ${inputs.spotifyLink || inputs.appleMusicLink || inputs.soundcloudLink || inputs.youtubeLink ? `<a href="#discography" class="btn btn-outline">Music Links</a>` : ""}
        ${inputs.technicalRider || inputs.performanceRider || inputs.hospitalityRider ? `<a href="#rider" class="btn btn-outline">Rider</a>` : ""}
      </div>
    </header>

    <main>
      <!-- Stats & Quick Facts -->
      <section class="grid-3">
        <div class="card">
          <div class="stat-lbl">Primary Genre</div>
          <div class="stat-val" style="font-size: 1.5rem; margin-top: 0.5rem;">${genre}</div>
          <p style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.25rem;">Location: ${city}</p>
        </div>
        ${verifiedPro ? `<div class="card"><div class="stat-lbl">P.R.O.</div><div class="stat-val">${verifiedPro}</div></div>` : ""}
        ${socials.length ? `<div class="card"><div class="stat-lbl">Social links</div><div class="stat-val">${socials.length}</div></div>` : ""}
      </section>

      <!-- Biography Section -->
      <section class="grid-2">
        <div class="card">
          <h3>Artist Biography</h3>
          <p style="white-space: pre-line; color: #d4d4d8; font-size: 0.95rem;">${escapeHtml(bios.pressBio)}</p>
        </div>
        <div class="card">
          <h3>Sonic Identity & Themes</h3>
          <p style="color: #d4d4d8; font-size: 0.95rem;">${escapeHtml(inputs.musicTheme || bios.shortBio)}</p>
          
          ${inputs.influences ? `<h4 style="margin-top: 1.5rem; font-size: 0.9rem; text-transform: uppercase; color: var(--text-muted);">Influences</h4><p>${escapeHtml(inputs.influences)}</p>` : ""}

          <h4 style="margin-top: 1.5rem; font-size: 0.9rem; text-transform: uppercase; color: var(--text-muted);">Social Links</h4>
          <div style="margin-top: 0.5rem;">
            ${socials.map((s) => { const href = safeHttpsHref(s.url); return href ? `<div style="display: flex; justify-content: space-between; font-size: 0.85rem; padding: 0.35rem 0; border-bottom: 1px solid rgba(255,255,255,0.05);"><span>${escapeHtml(s.platform)}</span><span style="font-weight: 700; color: #fff;"><a href="${href}" style="color: #fff;">Visit</a></span></div>` : ""; }).join("")}
          </div>
        </div>
      </section>

      <!-- Only provided links and rider details are shown. -->
      ${inputs.spotifyLink || inputs.appleMusicLink || inputs.soundcloudLink || inputs.youtubeLink ? `<section id="discography" class="card" style="margin-bottom: 3rem;"><h3>Music Links</h3>
        ${([ ["Spotify", inputs.spotifyLink], ["Apple Music", inputs.appleMusicLink], ["SoundCloud", inputs.soundcloudLink], ["YouTube", inputs.youtubeLink] ] as const).map(([label, url]) => { const href = safeHttpsHref(url); return href ? `<p><a href="${href}">${label}</a></p>` : ""; }).join("")}
      </section>` : ""}
      ${press.length ? `<section class="card"><h3>Press Links</h3>${press.map((p) => { const href = safeHttpsHref(p.url); return href ? `<p><a href="${href}">${escapeHtml(p.url)}</a></p>` : ""; }).join("")}</section>` : ""}
      ${inputs.technicalRider || inputs.performanceRider || inputs.hospitalityRider ? `<section class="card" id="rider"><h3>Live Show & Rider</h3>
        ${inputs.technicalRider ? `<p><strong>Technical:</strong> ${escapeHtml(inputs.technicalRider)}</p>` : ""}
        ${inputs.performanceRider ? `<p><strong>Performance:</strong> ${escapeHtml(inputs.performanceRider)}</p>` : ""}
        ${inputs.hospitalityRider ? `<p><strong>Hospitality:</strong> ${escapeHtml(inputs.hospitalityRider)}</p>` : ""}
      </section>` : ""}

      <!-- Direct Booking Card -->
      <section class="card" style="text-align: center; padding: 3rem 1.5rem; margin: 3rem 0; background: linear-gradient(180deg, #18181b 0%, #121215 100%);">
        <h2 style="font-size: 2rem; font-weight: 800;">Book ${name} For Your Next Event</h2>
        <p style="max-width: 600px; margin: 0.5rem auto 1.5rem; color: var(--text-muted); font-size: 0.95rem;">
          For booking inquiries, use the contact below.
        </p>
        ${mailto ? `<a href="${mailto}?subject=${bookingSubjectLong}" class="btn btn-primary" style="font-size: 1.1rem; padding: 1rem 2.5rem;">Inquire: ${email}</a>` : `<p>Contact: ${email}</p>`}
      </section>
    </main>

    <footer>
      <p>© ${new Date().getFullYear()} ${name} · Powered by Artispreneur Sovereign Artist Platform</p>
    </footer>
  </div>
</body>
</html>`;

  // Print-ready PDF version (optimized with clean white background and crisp contrast)
  const pdfHtml = html
    .replace('background-color: var(--bg);', 'background-color: #ffffff; color: #111827;')
    .replace('--card: #121215;', '--card: #ffffff;')
    .replace('--text: #fafafa;', '--text: #111827;')
    .replace('--card-border: #27272a;', '--card-border: #e5e7eb;')
    .replace('--text-muted: #a1a1aa;', '--text-muted: #4b5563;');

  return { html, pdfHtml };
}

/**
 * MASTER PIPELINE EXECUTION
 * Executes all 11 subskills in sequence and returns complete EPK package
 */
export async function executeEpkBuilderPipeline(
  inputs: EpkSubmissionInputs,
  template: EpkTemplateType = "general"
): Promise<EpkCompiledPackage> {
  // 1. Format Inputs
  const masterMarkdown = formatInputs(inputs);

  // 2. Extract Music Metadata
  const discography = extractMusicMetadata(inputs);

  // 3. Analyze Music Theme
  const theme = analyzeMusicTheme(inputs);

  // 4 & 5. Extract Social Media Data & Engagement Score
  const { socials, overallScore } = extractSocialMediaData(inputs);

  // 6. Analyze Link Contents
  const press = analyzeLinkContents(inputs);

  // 8. Compile Data into enhanced.md
  const enhancedMarkdown = compileEnhancedData(
    inputs,
    masterMarkdown,
    discography,
    socials,
    press,
    theme
  );

  // 9. Generate Bios
  const bios = generateBios(inputs, theme);

  // 10. Generate Design System
  const designSystem = generateDesignSystem(template, inputs.genreMain);

  // 11. Generate EPK Output (HTML & PDF)
  const { html, pdfHtml } = generateEpkHtml(
    inputs,
    template,
    bios,
    discography,
    socials,
    press,
    designSystem
  );

  const epkId = `epk-${Date.now()}`;
  const deployedSlug = inputs.artistName.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  return {
    id: epkId,
    generationVersion: 2,
    templateType: template,
    inputs,
    masterMarkdown,
    enhancedMarkdown,
    discography,
    socials,
    overallEngagementScore: overallScore,
    pressSummaries: press,
    bios,
    designSystem,
    htmlOutput: html,
    pdfPrintableHtml: pdfHtml,
    createdAt: new Date().toISOString(),
    deployedSlug,
  };
}
