import { z } from "zod";
import { createHash } from "node:crypto";

const https = z.string().url().max(550).refine(s => { const u = new URL(s); return u.protocol === "https:" && !u.username && !u.password; });
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(d => {const t = new Date(d); return Number.isFinite(+t) && t.toISOString().slice(0,10) === d; });
const short = z.string().trim().min(1).max(130);
const photo = z.object({ data: z.string().max(220_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/), alt: short, credit: short, source: https, kind: z.enum(["press-photo", "release-art"]), approvedForKit: z.literal(true), crop: z.number().int().min(0).max(100).default(50) }).strict();
export const premiumBrief = z.object({
  asOf: day, audience: z.enum(["general", "booking", "media", "brand"]).default("general"),
  artist: z.object({ name: short, identity: short, location: short, genre: short, booking: z.string().email().max(180), bio: z.array(z.string().trim().min(20).max(390)).max(5), bioSource: https }).strict(),
  photos: z.array(photo).max(5),
  releases: z.array(z.object({title: short, date: day.optional(), year: z.string().regex(/^\d{4}$/).optional(), type: short, detail: z.string().max(180).optional(), source: https}).strict().refine(r => r.date || r.year)).max(6),
  links: z.array(z.object({label: short, url: https, kind: z.enum(["music", "social", "site"])}).strict()).max(6),
  proof: z.array(z.object({ label: short, value: short, date: day, source: https, kind: z.enum(["audience", "career"]).default("audience") }).strict()).max(3).default([]),
  press: z.array(z.object({outlet: short,title: short,date: day,source: https}).strict()).max(2).default([]),
}).strict();
const e = (s: string) => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const pretty = (d: string) => new Intl.DateTimeFormat("en-US", {dateStyle:"medium", timeZone:"UTC"}).format(new Date(d));
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const distinctPhotos = (photos: z.infer<typeof photo>[]) => new Set(photos.map(p => createHash("sha256").update(Buffer.from(p.data.split(",")[1], "base64")).digest("hex"))).size;

type PremiumBrief = z.infer<typeof premiumBrief>;

/** EPK specialist: prepare the sourced editorial order and eligible cover release. */
export function planPremiumEpk(brief: PremiumBrief) {
  const releases = [...brief.releases].sort((x,y) => (y.date ?? `${y.year}-00-00`).localeCompare(x.date ?? `${x.year}-00-00`));
  const latest = releases.find(r => r.date && r.date <= brief.asOf);
  return { brief, releases, latest };
}

type PremiumPlan = ReturnType<typeof planPremiumEpk>;

/** Outreach reviewer: check whether the package can be used by its intended reader. */
export function reviewPremiumEpk({ brief, releases, latest }: PremiumPlan) {
  const { artist: a, photos, links, proof, press } = brief;
  const pending: string[] = [];
  if (photos.length < 4 || photos.filter(p => p.kind === "press-photo").length < 2 || distinctPhotos(photos) !== photos.length || photos[0]?.kind !== "press-photo" || photos[1]?.kind !== "press-photo") pending.push("Provide at least four different approved images, with an artist cover photograph first and a different artist portrait second. Release artwork is supplemental, not a press portrait.");
  if (a.bio.length < 2 || words(a.bio.join(" ")) < 75) pending.push("Add an artist-approved, sourced bio with at least two paragraphs and 75 words.");
  if (releases.length < 2 || !latest) pending.push("Provide at least two sourced releases, including a confirmed day-level release date for a released record.");
  if (!links.some(l => l.kind === "music")) pending.push("Confirm at least one official music platform link.");
  if (!proof.length && !press.length) pending.push("Supply dated audience proof or attributed press; never fill the gap with estimates.");
  if (proof.some(p => p.date > brief.asOf) || press.some(p => p.date > brief.asOf)) pending.push("Remove audience or press evidence dated after the kit snapshot.");
  return pending;
}

/** Render only from the reviewed plan. Keep source facts immutable across handoffs. */
async function compilePremiumEpk({ brief, releases, latest }: PremiumPlan, render: (html: string) => Promise<Buffer>) {
  const { artist: a, photos, links, proof, press } = brief;
  if (!latest) throw new Error("EPK plan has no released feature");
  const lead = latest;
  const image = (i: number, crop = photos[i].crop) => `<img src="${photos[i].data}" alt="${e(photos[i].alt)}" style="object-position:center ${crop}%">`;
  const label = (title: string) => `<h2>${title}</h2>`;
  const foot = (n: string) => `<footer><span>${e(a.name)} · EPK</span><span>${e(pretty(brief.asOf))} · ${e(brief.audience)}</span><span>${n}</span></footer>`;
  const link = (url: string, text: string) => `<a href="${e(url)}">${e(text)}</a>`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(a.name)} | Electronic Press Kit</title><style>
  @page{size:letter;margin:0}*{box-sizing:border-box}html{color-scheme:dark}body{margin:0;background:#111110;color:#f4eee1;font:15px/1.51 Arial,sans-serif}a{color:#ebcf83;overflow-wrap:anywhere}p{margin:0 0 12px}h1,h3{font-family:Georgia,serif;line-height:1.05;margin:0}h2,.eyebrow{font:700 12px/1.3 Arial,sans-serif;letter-spacing:.25em;text-transform:uppercase;color:#dbb657}h2{margin:0 0 18px}h2::after{content:"";display:block;background:#dbb657;width:72px;height:2px;margin-top:9px}.sheet{max-width:816px;margin:0 auto;background:#151513;position:relative;min-height:1040px;padding:52px 55px 75px;overflow-wrap:anywhere}.sheet+.sheet{border-top:1px solid #423a29}.cover{display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;isolation:isolate}.cover img,.cover::after{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1}.cover::after{content:"";background:linear-gradient(180deg,#1119,transparent 29%,#1114 53%,#111 97%)}.cover h1{font-size:clamp(52px,8.8vw,92px);margin:12px 0 13px}.cover h3{font-size:23px;color:#efd597;font-style:italic;line-height:1.2}.cover .label{display:inline-block;margin-top:19px;border:1px solid #c9a24b;padding:8px 13px;font-size:12px;color:#f6dd93;letter-spacing:.11em}.cap{display:flex;justify-content:space-between;gap:12px}.story{display:grid;grid-template-columns:1.45fr 1fr;gap:26px}.story img,.gallery img{width:100%;height:100%;object-fit:cover;display:block}.portrait{height:310px}.story p:first-child{font:22px/1.28 Georgia,serif}.facts{margin:13px 0 0}.row{display:flex;gap:12px;justify-content:space-between;padding:9px 0;border-bottom:1px solid #3f382a}.row b{color:#ead292;font-weight:500;text-align:right}.gallery{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:158px 158px;gap:7px;margin-bottom:12px}.gallery figure{margin:0;height:100%;min-width:0;position:relative}.gallery figure:first-child{grid-row:span 2}.gallery img{border:1px solid #463f31}.gallery small{position:absolute;bottom:0;right:0;padding:2px 5px;background:#111d;color:#fff;font:9px Arial}.gallery[data-count="4"] figure:last-child{grid-column:span 2}.sub{margin-top:25px}.release,.press{padding:10px 0;border-bottom:1px solid #40382b}.release{display:grid;grid-template-columns:122px 1fr;gap:12px}.release time{color:#ddbd70;font-size:13px}.release strong,.press strong{font:19px Georgia,serif}.release small,.press small{display:block;color:#c8bdac;margin-top:3px}.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px}.tile{display:block;min-width:0;border:1px solid #41392b;background:#1e1d19;padding:15px 17px}.tile h3{font-size:29px;color:#f1d287;margin:7px 0}.tile small,.note{color:#ccc1af;font-size:11px}.closing{min-height:250px;margin:28px 0 0;display:grid;grid-template-columns:1fr 1fr;align-items:center;border:1px solid #41392b;background:#1e1d19}.closing img{width:100%;height:250px;object-fit:contain;display:block;background:#111}.closing div{padding:20px}.closing h3{font-size:clamp(19px,4vw,32px);color:#f4eee1;margin-top:7px}.bio-band{margin-top:28px;padding:18px 22px;border-left:3px solid #c9a24b;background:#1e1d19;font:italic 22px/1.35 Georgia,serif;color:#ead292}.contact{background:#d1ad5a;color:#17130a;padding:16px 22px;margin-top:25px}.contact h2,.contact a{color:#17130a}.contact h2{margin-bottom:3px}.contact h2::after{display:none}.contact a{font:700 22px/1.3 Georgia,serif}footer{position:absolute;bottom:27px;left:55px;right:55px;padding-top:9px;border-top:1px solid #41392c;color:#c8bdac;display:flex;justify-content:space-between;gap:10px;font-size:9px;letter-spacing:.13em;text-transform:uppercase}.skip{position:absolute;left:1em;top:-4em;z-index:2}.skip:focus{top:1em}
  @media(max-width:560px){.sheet{min-height:0;padding:34px 22px 90px}.cover{min-height:78vh}.cover h1{font-size:clamp(38px,12vw,65px)}.story{grid-template-columns:1fr}.closing img{height:140px}.portrait{height:300px}.gallery{grid-template-rows:95px 95px}.tiles{grid-template-columns:1fr}.release{grid-template-columns:83px 1fr}.release time{font-size:11px}footer{left:22px;right:22px}}@media print{.sheet{width:8.5in;height:11in;min-height:0;max-width:none;border:0!important;break-after:page;print-color-adjust:exact;-webkit-print-color-adjust:exact}.sheet:last-child{break-after:auto}.skip{display:none}}
  </style></head><body><a class="skip" href="#artist">Skip to artist bio</a><main>
  <section class="sheet cover" aria-label="Cover">${image(0)}<div class="cap eyebrow"><span>Electronic press kit</span><span>${e(brief.asOf.slice(0,4))}</span></div><div><div class="eyebrow">${e(a.genre)} · ${e(a.location)}</div><h1>${e(a.name)}</h1><h3>${e(a.identity)}</h3><div class="label">Featured release · ${e(lead.title)} · ${e(pretty(lead.date!))}</div></div></section>
  <section class="sheet" id="artist">${label("The artist")}<div class="story"><div>${a.bio.map(p => `<p>${e(p)}</p>`).join("")}</div><aside><div class="portrait">${image(1)}</div><dl class="facts"><div class="row"><dt>Genre</dt><dd><b>${e(a.genre)}</b></dd></div><div class="row"><dt>Based in</dt><dd><b>${e(a.location)}</b></dd></div><div class="row"><dt>Featured</dt><dd><b>${e(lead.title)}</b></dd></div></dl></aside></div>${words(a.bio.join(" ")) < 175 ? `<div class="bio-band">${e(a.identity)}</div>` : ""}<div class="sub note">Artist bio: ${link(a.bioSource,"Source")}</div>${foot("02")}</section>
  <section class="sheet">${label("Gallery")}<div class="gallery" data-count="${photos.length}">${photos.map((p,i) => `<figure>${image(i)}<small>${i+1}</small></figure>`).join("")}</div><p class="note">${photos.map((p,i) => `${i+1} ${link(p.source,p.credit)}${p.kind === "release-art" ? " (artwork)" : ""}`).join(" · ")}</p><div class="sub">${label("Discography")}${releases.map(r => `<article class="release"><time>${e(r.date ? pretty(r.date) : r.year!)}</time><div><strong>${link(r.source,r.title)}</strong><small>${e(r.type)}${r.date && r.date > brief.asOf ? " · Scheduled" : ""}${r.detail ? " · "+e(r.detail) : ""}</small></div></article>`).join("")}</div>${foot("03")}</section>
  <section class="sheet">${proof.length ? label(proof.some(p=>p.kind==="audience") ? "Reach & engagement" : "Catalog highlights")+`<div class="tiles">${proof.map(p=>`<div class="tile"><div class="eyebrow">${e(p.label)}</div><h3>${e(p.value)}</h3><small>${link(p.source,`${p.kind === "career" ? "Reference checked" : "As of"} ${pretty(p.date)}`)}</small></div>`).join("")}</div>` : ""}<div class="sub">${label("Listen & follow")}<div class="tiles">${links.map(l=>`<div class="tile">${link(l.url,l.label)}</div>`).join("")}</div></div>${press.length ? `<div class="sub">${label("In the press")}${press.map(p=>`<article class="press"><small>${e(p.outlet)} · ${e(pretty(p.date))}</small><strong>${link(p.source,p.title)}</strong></article>`).join("")}</div>` : ""}<div class="contact">${label("Booking & press")}${link(`mailto:${a.booking}`,a.booking)}</div>${!press.length && proof.length < 2 && links.length <= 4 ? `<aside class="closing">${image(0)}<div><span class="eyebrow">Featured record</span><h3>${link(lead.source,lead.title)}</h3><p class="note">${e(pretty(lead.date!))}</p></div></aside>` : ""}${foot("04")}</section>
  </main></body></html>`;
  const pdf = await render(html);
  if (pdf.length < 1000 || pdf.subarray(0,5).toString() !== "%PDF-") throw new Error("EPK PDF was not rendered");
  return { status:"review_required" as const, pending: [] as string[], visualReview:"required" as const, published:false as const, html, pdf };
}

export async function runPremiumEpk(raw: unknown, render: (html: string) => Promise<Buffer>) {
  const plan = planPremiumEpk(premiumBrief.parse(raw));
  const pending = reviewPremiumEpk(plan);
  if (pending.length) return { status:"needs_input" as const, pending, visualReview:"required" as const, published:false as const };
  return compilePremiumEpk(plan, render);
}

export async function executePremiumEpkTeam(brief: PremiumBrief, tools: {
  render: (html: string) => Promise<Buffer>;
  savePrivate: (kit: { html: string; pdf: Buffer }) => Promise<{ htmlUrl: string; pdfUrl: string }>;
}) {
  const plan = planPremiumEpk(brief);
  const pending = reviewPremiumEpk(plan);
  const handoffs = [
    { specialistId: "epk-builder-agent", operation: "plan_sourced_kit", outcome: "completed" },
    { specialistId: "outreach-agent", operation: "review_evidence", outcome: pending.length ? "needs_input" : "passed" },
  ];
  if (pending.length) return { status: "needs_input" as const, pending, handoffs, visualReview: "required" as const, published: false as const };
  const kit = await compilePremiumEpk(plan, tools.render);
  const links = await tools.savePrivate({ html: kit.html, pdf: kit.pdf });
  return { status: kit.status, handoffs: [...handoffs,
    { specialistId: "day-to-day-manager", operation: "render_and_save_private_pair", outcome: "completed" },
  ], visualReview: kit.visualReview, published: kit.published, ...links };
}
