/**
 * HyperFrames composition builder — client-safe, deterministic.
 *
 * The agent never writes raw video HTML. It fills a small VideoSpec (scenes of
 * text + timing + a style), and this module compiles it into a valid
 * HyperFrames composition (HTML + GSAP timeline registered on
 * window.__timelines). Same spec in, same video out — lint-clean every time.
 *
 * Render paths: HeyGen cloud (lib/video/heygen.ts), or locally with
 * `npx hyperframes render` on the downloaded project.
 */

export const VIDEO_FORMATS = {
  portrait: { width: 1080, height: 1920, aspect: "9:16", label: "Vertical 9:16 (Reels, TikTok, Shorts)" },
  landscape: { width: 1920, height: 1080, aspect: "16:9", label: "Landscape 16:9 (YouTube)" },
  square: { width: 1080, height: 1080, aspect: "1:1", label: "Square 1:1 (feed)" },
} as const;
export type VideoFormat = keyof typeof VIDEO_FORMATS;

export const VIDEO_STYLES = {
  midnight: { bg: "#0b0b12", fg: "#f5f5f7", soft: "rgba(245,245,247,0.68)", accent: "#c0272d", onAccent: "#ffffff", glow: "rgba(192,39,45,0.55)" },
  press: { bg: "#ffffff", fg: "#0d0d12", soft: "rgba(13,13,18,0.62)", accent: "#c0272d", onAccent: "#ffffff", glow: "rgba(192,39,45,0.16)" },
  sunset: { bg: "#1a0b12", fg: "#fff7ed", soft: "rgba(255,247,237,0.72)", accent: "#f5c100", onAccent: "#1a0b12", glow: "rgba(217,119,6,0.6)" },
  mono: { bg: "#111111", fg: "#ffffff", soft: "rgba(255,255,255,0.6)", accent: "#ffffff", onAccent: "#111111", glow: "rgba(255,255,255,0.12)" },
} as const;
export type VideoStyle = keyof typeof VIDEO_STYLES;

export interface VideoScene {
  headline: string;
  sub?: string;
  seconds: number;
}

export interface VideoSpec {
  title: string;
  format: VideoFormat;
  style: VideoStyle;
  artist?: string;
  scenes: VideoScene[];
  /** Optional closing call to action, e.g. "Out June 12 — pre-save now". */
  cta?: string;
}

export const MAX_SCENES = 8;
export const MIN_SCENE_SECONDS = 1.5;
export const MAX_SCENE_SECONDS = 8;
const CTA_SECONDS = 3;

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Clamp and normalize a spec so any agent output compiles safely. */
export function normalizeSpec(spec: VideoSpec): VideoSpec {
  const format: VideoFormat = spec.format in VIDEO_FORMATS ? spec.format : "portrait";
  const style: VideoStyle = spec.style in VIDEO_STYLES ? spec.style : "midnight";
  const scenes = (spec.scenes ?? [])
    .filter((s) => s && typeof s.headline === "string" && s.headline.trim())
    .slice(0, MAX_SCENES)
    .map((s) => ({
      headline: s.headline.trim().slice(0, 90),
      sub: s.sub?.trim().slice(0, 140) || undefined,
      seconds: round(Math.min(MAX_SCENE_SECONDS, Math.max(MIN_SCENE_SECONDS, Number(s.seconds) || 3))),
    }));
  if (scenes.length === 0) scenes.push({ headline: spec.title || "New release", sub: undefined, seconds: 3 });
  return {
    title: (spec.title || "Promo video").trim().slice(0, 120),
    format,
    style,
    artist: spec.artist?.trim().slice(0, 60) || undefined,
    scenes,
    cta: spec.cta?.trim().slice(0, 80) || undefined,
  };
}

export function totalSeconds(spec: VideoSpec): number {
  const s = normalizeSpec(spec);
  return round(s.scenes.reduce((a, sc) => a + sc.seconds, 0) + (s.cta ? CTA_SECONDS : 0));
}

function words(text: string): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => `<span class="w">${esc(w)}</span>`)
    .join(" ");
}

/** Compile a VideoSpec into a HyperFrames composition (index.html). */
export function buildComposition(input: VideoSpec): string {
  const spec = normalizeSpec(input);
  const { width, height } = VIDEO_FORMATS[spec.format];
  const c = VIDEO_STYLES[spec.style];
  const portrait = height > width;
  const base = Math.min(width, height);
  const headlinePx = Math.round(base * (portrait ? 0.105 : 0.085));
  const subPx = Math.round(base * 0.038);
  const kickerPx = Math.round(base * 0.026);
  const pad = Math.round(base * 0.08);

  type Timed = { id: string; start: number; dur: number; html: string; isCta: boolean };
  const timed: Timed[] = [];
  let t = 0;
  spec.scenes.forEach((sc, i) => {
    timed.push({
      id: `s${i + 1}`,
      start: round(t),
      dur: sc.seconds,
      isCta: false,
      html:
        (spec.artist ? `<p class="kicker">${esc(spec.artist)}</p>` : "") +
        `<h1 class="headline">${words(sc.headline)}</h1>` +
        (sc.sub ? `<p class="sub">${esc(sc.sub)}</p>` : ""),
    });
    t += sc.seconds;
  });
  if (spec.cta) {
    timed.push({
      id: "cta",
      start: round(t),
      dur: CTA_SECONDS,
      isCta: true,
      html:
        (spec.artist ? `<p class="kicker">${esc(spec.artist)}</p>` : "") +
        `<p class="pill">${esc(spec.cta)}</p>`,
    });
    t += CTA_SECONDS;
  }
  const total = round(t);

  const sceneEls = timed
    .map(
      (s) =>
        `      <section id="${s.id}" class="clip scene${s.isCta ? " cta" : ""}" data-start="${s.start}" data-duration="${s.dur}" data-track-index="1">\n        ${s.html}\n      </section>`,
    )
    .join("\n");

  const tweens = timed
    .map((s, i) => {
      const last = i === timed.length - 1;
      const lines = [
        `      tl.fromTo("#${s.id}", { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "power1.out" }, ${s.start});`,
      ];
      if (s.isCta) {
        lines.push(
          `      tl.fromTo("#${s.id} .pill", { scale: 0.86, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(1.7)" }, ${round(s.start + 0.1)});`,
        );
      } else {
        lines.push(
          `      tl.fromTo("#${s.id} .w", { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, stagger: 0.07, ease: "power3.out" }, ${round(s.start + 0.1)});`,
          `      tl.fromTo("#${s.id} .sub", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: "power2.out" }, ${round(s.start + 0.45)});`,
        );
      }
      if (spec.artist) {
        lines.push(
          `      tl.fromTo("#${s.id} .kicker", { opacity: 0 }, { opacity: 1, duration: 0.3 }, ${round(s.start + 0.05)});`,
        );
      }
      if (!last) {
        lines.push(`      tl.to("#${s.id}", { opacity: 0, duration: 0.3, ease: "power1.in" }, ${round(s.start + s.dur - 0.3)});`);
      }
      return lines.join("\n");
    })
    .join("\n");

  return `<!doctype html>
<html lang="en" data-resolution="${spec.format}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${width}, height=${height}" />
    <title>${esc(spec.title)}</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: ${width}px; height: ${height}px; overflow: hidden; background: ${c.bg}; }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; font-family: Inter, "Helvetica Neue", Arial, sans-serif; color: ${c.fg}; }
      #glow { position: absolute; inset: -20%; background: radial-gradient(60% 45% at 70% 20%, ${c.glow}, transparent 70%), radial-gradient(50% 40% at 15% 90%, ${c.glow}, transparent 70%); }
      .scene { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; padding: ${pad}px; opacity: 0; }
      .kicker { font-size: ${kickerPx}px; font-weight: 700; letter-spacing: 0.28em; text-transform: uppercase; color: ${c.accent}; margin-bottom: ${Math.round(kickerPx * 1.4)}px; }
      .headline { font-size: ${headlinePx}px; font-weight: 800; line-height: 1.02; letter-spacing: -0.035em; }
      .w { display: inline-block; }
      .sub { margin-top: ${Math.round(subPx * 1.1)}px; font-size: ${subPx}px; line-height: 1.35; color: ${c.soft}; max-width: 92%; }
      .cta { align-items: center; text-align: center; }
      .pill { display: inline-block; padding: ${Math.round(subPx * 0.7)}px ${Math.round(subPx * 1.3)}px; border-radius: 999px; background: ${c.accent}; color: ${c.onAccent}; font-size: ${Math.round(subPx * 1.15)}px; font-weight: 800; letter-spacing: -0.01em; }
      #bar { position: absolute; left: ${pad}px; right: ${pad}px; bottom: ${Math.round(pad * 0.7)}px; height: ${Math.max(4, Math.round(base * 0.006))}px; background: ${c.accent}; transform-origin: left center; border-radius: 99px; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${width}" data-height="${height}">
      <div id="glow" class="clip" data-start="0" data-duration="${total}" data-track-index="0"></div>
${sceneEls}
      <div id="bar" class="clip" data-start="0" data-duration="${total}" data-track-index="2"></div>
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      const tl = gsap.timeline({ paused: true });
      tl.fromTo("#glow", { scale: 1 }, { scale: 1.18, duration: ${total}, ease: "none" }, 0);
      tl.fromTo("#bar", { scaleX: 0 }, { scaleX: 1, duration: ${total}, ease: "none" }, 0);
${tweens}
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
`;
}

/** Markdown script shown in the Library alongside the video. */
export function specToMarkdown(input: VideoSpec): string {
  const spec = normalizeSpec(input);
  const f = VIDEO_FORMATS[spec.format];
  const lines = [
    `# ${spec.title}`,
    "",
    `**Format:** ${f.label} · **Length:** ${totalSeconds(spec)}s · **Style:** ${spec.style}${spec.artist ? ` · **Artist:** ${spec.artist}` : ""}`,
    "",
    "## Script",
    ...spec.scenes.map((s, i) => `${i + 1}. **${s.headline}**${s.sub ? ` — ${s.sub}` : ""} _(${s.seconds}s)_`),
  ];
  if (spec.cta) lines.push(`${spec.scenes.length + 1}. Call to action: **${spec.cta}** _(${CTA_SECONDS}s)_`);
  lines.push(
    "",
    "_Built with HyperFrames. Preview it here, render an MP4 in the cloud, or download the project and run `npx hyperframes render`._",
  );
  return lines.join("\n");
}

export interface VideoPayload {
  kind: "hyperframes";
  spec: VideoSpec;
  render?: {
    id: string;
    status: string;
    video_url?: string | null;
    error?: string | null;
    updated_at: string;
  };
}

export function isVideoPayload(v: unknown): v is VideoPayload {
  return Boolean(v && typeof v === "object" && (v as VideoPayload).kind === "hyperframes" && (v as VideoPayload).spec);
}

/** Preview wrapper: plays the paused timeline on a loop inside an iframe. */
export function previewDocument(html: string): string {
  const player = `<script>
window.addEventListener("load", function () {
  var tl = window.__timelines && window.__timelines.main;
  if (!tl) return;
  tl.eventCallback("onComplete", function () { setTimeout(function () { tl.restart(); }, 700); });
  tl.play(0);
});
</script>`;
  return html.replace("</body>", `${player}\n  </body>`);
}
