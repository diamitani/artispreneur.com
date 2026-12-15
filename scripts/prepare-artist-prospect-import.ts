/**
 * Prepare public artist-listing CSV batches from the prospect spreadsheets.
 *
 * This script deliberately keeps contact email in the private `email` column:
 * the directory importer uses it only to auto-verify a future claim and never
 * returns it from a public artist page. Public image URLs are used only when
 * the supplied source has already provided one (for example SoundCloud's
 * avatar URL). `--enrich-images` can also read public Open Graph images from
 * supplied profile/site URLs, without signing in or bypassing access controls.
 *
 * Usage:
 *   npx tsx scripts/prepare-artist-prospect-import.ts \
 *     --instagram /path/to/prospects.xlsx \
 *     --verified /path/to/verified-artists.csv \
 *     --soundcloud /path/to/soundcloud.csv \
 *     --output /tmp/artists-import.csv
 *
 * The output is split by `--batch-size` (default 1,500), safely below the
 * admin import endpoint's 2,000-row limit. Pass `--enrich-images` only when
 * you want to fetch source pages; SoundCloud avatars need no enrichment.
 */
import fs from "node:fs/promises";
import path from "node:path";
import ExcelJS from "exceljs";
import { cleanText, normalizeEmail, normalizeUrl, parseCsv, slugify, type ArtistLinks } from "../lib/artist-listing-shared";

type Args = {
  instagram?: string;
  verified?: string;
  soundcloud?: string;
  output?: string;
  batchSize: number;
  enrichImages: boolean;
};

type ImportArtist = {
  name: string;
  slug: string;
  genre: string;
  city: string;
  bio: string;
  website: string;
  email: string;
  image_url: string;
  links: ArtistLinks;
  sourceKey: string;
};

const OUTPUT_HEADERS = ["name", "slug", "genre", "city", "bio", "website", "email", "image_url", "instagram", "tiktok", "youtube", "spotify", "apple", "soundcloud"] as const;

function argsFrom(argv: string[]): Args {
  const value = (flag: string) => argv[argv.indexOf(flag) + 1];
  const batchSize = Number(value("--batch-size") ?? 1500);
  return {
    instagram: value("--instagram"),
    verified: value("--verified"),
    soundcloud: value("--soundcloud"),
    output: value("--output"),
    batchSize: Number.isSafeInteger(batchSize) && batchSize > 0 && batchSize <= 2000 ? batchSize : 1500,
    enrichImages: argv.includes("--enrich-images"),
  };
}

function cell(value: ExcelJS.CellValue | undefined): string {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (value && typeof value === "object" && "text" in value) return String(value.text ?? "");
  return "";
}

function csvEscape(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

function csvLine(values: readonly string[]): string {
  return values.map(csvEscape).join(",");
}

function firstUrl(...values: unknown[]): string {
  for (const value of values) {
    const url = normalizeUrl(value);
    if (url) return url;
  }
  return "";
}

function canonical(value: string): string {
  return value.trim().toLowerCase().replace(/\/$/, "");
}

function finalSlug(base: string, suffix: string, occupied: Set<string>): string {
  const first = slugify(base) || slugify(suffix) || "artist";
  if (!occupied.has(first)) return first;
  const tagged = slugify(`${first}-${suffix}`) || first;
  if (!occupied.has(tagged)) return tagged;
  let number = 2;
  while (occupied.has(`${tagged}-${number}`)) number++;
  return `${tagged}-${number}`;
}

function merge(target: ImportArtist, incoming: ImportArtist): ImportArtist {
  return {
    ...target,
    name: target.name || incoming.name,
    genre: target.genre || incoming.genre,
    city: target.city || incoming.city,
    bio: target.bio || incoming.bio,
    website: target.website || incoming.website,
    email: target.email || incoming.email,
    image_url: target.image_url || incoming.image_url,
    links: { ...incoming.links, ...target.links },
  };
}

async function readInstagram(file: string): Promise<ImportArtist[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(file);
  const sheet = workbook.worksheets.find((candidate) => {
    let hasHandle = false;
    candidate.getRow(1).eachCell((entry) => {
      if (cell(entry.value) === "handle") hasHandle = true;
    });
    return hasHandle;
  });
  if (!sheet) throw new Error("The Instagram workbook has no sheet with a handle column.");
  const headers = new Map<string, number>();
  sheet.getRow(1).eachCell((value, column) => headers.set(cell(value.value).trim().toLowerCase(), column));
  const get = (row: ExcelJS.Row, key: string) => cell(row.getCell(headers.get(key) ?? 0).value);
  const artists: ImportArtist[] = [];
  for (let number = 2; number <= sheet.rowCount; number++) {
    const row = sheet.getRow(number);
    const handle = cleanText(get(row, "handle"), 120).replace(/^@/, "");
    const name = cleanText(get(row, "name"), 120) || handle;
    if (!name) continue;
    const instagram = firstUrl(get(row, "profile_url"));
    const email = normalizeEmail(get(row, "email")) || normalizeEmail(get(row, "email_2"));
    artists.push({
      name,
      slug: "",
      genre: cleanText(get(row, "artist_type"), 80),
      city: "",
      bio: cleanText(get(row, "full_bio"), 1500) || cleanText(get(row, "bio_snippet"), 1500),
      website: firstUrl(get(row, "external_url")),
      email,
      image_url: "",
      links: instagram ? { instagram } : {},
      sourceKey: `instagram:${canonical(instagram || handle)}`,
    });
  }
  return artists;
}

async function readSoundCloud(file: string): Promise<ImportArtist[]> {
  const text = await fs.readFile(file, "utf8");
  const [header = [], ...rows] = parseCsv(text);
  const columns = new Map(header.map((value, index) => [value.trim().toLowerCase(), index]));
  const get = (row: string[], key: string) => row[columns.get(key.toLowerCase()) ?? -1] ?? "";
  return rows.flatMap((row) => {
    const username = cleanText(get(row, "SoundCloud Username"), 120);
    const name = cleanText(get(row, "Display Name"), 120) || cleanText(get(row, "Full Name"), 120) || username;
    if (!name) return [];
    const soundcloud = firstUrl(get(row, "SoundCloud URL"));
    const links: ArtistLinks = {};
    const mapped = [
      ["Instagram", "instagram"], ["TikTok", "tiktok"], ["YouTube", "youtube"], ["SoundCloud URL", "soundcloud"],
    ] as const;
    for (const [column, key] of mapped) {
      const url = firstUrl(get(row, column));
      if (url) links[key] = url;
    }
    return [{
      name,
      slug: "",
      genre: cleanText(get(row, "Genre/Tags"), 80),
      city: cleanText(get(row, "Location"), 80),
      bio: cleanText(get(row, "Bio/Description"), 1500),
      website: firstUrl(get(row, "Website")),
      email: normalizeEmail(get(row, "Email")),
      image_url: firstUrl(get(row, "Avatar URL")),
      links,
      sourceKey: `soundcloud:${canonical(soundcloud || username)}`,
    }];
  });
}

async function readVerified(file: string): Promise<ImportArtist[]> {
  const text = await fs.readFile(file, "utf8");
  const [header = [], ...rows] = parseCsv(text);
  const columns = new Map(header.map((value, index) => [value.trim().toLowerCase(), index]));
  const get = (row: string[], key: string) => row[columns.get(key.toLowerCase()) ?? -1] ?? "";
  return rows.flatMap((row) => {
    const handle = cleanText(get(row, "IG Handle"), 120).replace(/^@/, "");
    const name = cleanText(get(row, "Artist Name"), 120) || handle;
    if (!name) return [];
    const instagram = firstUrl(get(row, "Instagram URL"));
    return [{
      name,
      slug: "",
      genre: cleanText(get(row, "Artist Type"), 80),
      city: cleanText(get(row, "City / State"), 80),
      bio: "",
      website: firstUrl(get(row, "Source URL")),
      email: normalizeEmail(get(row, "Email")),
      image_url: "",
      links: instagram ? { instagram } : {},
      sourceKey: `instagram:${canonical(instagram || handle)}`,
    }];
  });
}

async function openGraphImage(url: string): Promise<string> {
  try {
    const response = await fetch(url, { headers: { "user-agent": "Artispreneur directory image fetcher/1.0" }, signal: AbortSignal.timeout(10_000) });
    if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) return "";
    const html = await response.text();
    const match = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/i)
      ?? html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i);
    return match ? firstUrl(match[1]) : "";
  } catch {
    return "";
  }
}

async function enrichImages(artists: ImportArtist[]): Promise<void> {
  const missing = artists.filter((artist) => !artist.image_url && (artist.website || artist.links.instagram));
  const WORKERS = 4;
  let next = 0;
  async function worker() {
    while (next < missing.length) {
      const artist = missing[next++];
      artist.image_url = await openGraphImage(artist.website || artist.links.instagram || "");
    }
  }
  await Promise.all(Array.from({ length: WORKERS }, worker));
}

function rowsForImport(artists: ImportArtist[]): string {
  return [
    csvLine(OUTPUT_HEADERS),
    ...artists.map((artist) => csvLine([
      artist.name, artist.slug, artist.genre, artist.city, artist.bio, artist.website, artist.email, artist.image_url,
      artist.links.instagram ?? "", artist.links.tiktok ?? "", artist.links.youtube ?? "", artist.links.spotify ?? "", artist.links.apple ?? "", artist.links.soundcloud ?? "",
    ])),
  ].join("\n") + "\n";
}

async function main() {
  const args = argsFrom(process.argv.slice(2));
  if (!args.output || (!args.instagram && !args.verified && !args.soundcloud)) {
    throw new Error("Use --output plus at least one source: --instagram workbook.xlsx, --verified artists.csv, and/or --soundcloud artists.csv.");
  }
  const supplied = [
    ...(args.instagram ? await readInstagram(args.instagram) : []),
    ...(args.verified ? await readVerified(args.verified) : []),
    ...(args.soundcloud ? await readSoundCloud(args.soundcloud) : []),
  ];
  const bySource = new Map<string, ImportArtist>();
  for (const artist of supplied) bySource.set(artist.sourceKey, bySource.has(artist.sourceKey) ? merge(bySource.get(artist.sourceKey)!, artist) : artist);
  const artists = Array.from(bySource.values());
  const occupied = new Set<string>();
  for (const artist of artists) {
    const suffix = artist.links.instagram?.split("/").filter(Boolean).pop() || artist.links.soundcloud?.split("/").filter(Boolean).pop() || "artist";
    artist.slug = finalSlug(artist.name, suffix, occupied);
    occupied.add(artist.slug);
  }
  if (args.enrichImages) await enrichImages(artists);

  await fs.mkdir(path.dirname(args.output), { recursive: true });
  const batches = Math.ceil(artists.length / args.batchSize);
  for (let index = 0; index < batches; index++) {
    const output = batches === 1 ? args.output : args.output.replace(/\.csv$/i, `-${index + 1}-of-${batches}.csv`);
    await fs.writeFile(output, rowsForImport(artists.slice(index * args.batchSize, (index + 1) * args.batchSize)));
  }
  console.log(JSON.stringify({ supplied: supplied.length, deduplicated: artists.length, batches, imageUrls: artists.filter((artist) => artist.image_url).length }, null, 2));
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
