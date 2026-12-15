/**
 * Catana semantic tags: genre, mood, themes and a one-line description,
 * suggested by a language model from the transcribed lyrics plus the measured
 * audio features (tempo, key, tuning, loudness, energy, frequency balance).
 *
 * These are SUGGESTIONS for the artist to accept or change, labelled source
 * "ai-suggestion" with the evidence they came from. They never overwrite a
 * genre from the file tags or the artist, and they are not written into the
 * track's primary genre until the artist accepts them in the Catalogue.
 * Genres are limited to the DSP genre list below so nothing exotic is invented.
 */
import { generateText, type LanguageModel } from "ai";
import { z } from "zod";

export const DSP_GENRES = [
  "Hip-Hop/Rap", "R&B/Soul", "Pop", "Afrobeats", "Amapiano", "Dancehall", "Reggae", "Reggaeton", "Latin", "Electronic", "Dance", "House",
  "Techno", "Drum & Bass", "Dubstep", "Rock", "Alternative", "Indie", "Metal", "Punk", "Country", "Folk", "Singer/Songwriter", "Jazz",
  "Blues", "Gospel/Christian", "Classical", "Soundtrack", "Ambient", "Lo-Fi", "Trap", "Drill", "Funk", "Disco", "World", "Children's Music",
  "Spoken Word", "Instrumental",
] as const;

const MOODS = [
  "happy", "uplifting", "romantic", "sensual", "confident", "aggressive", "angry", "dark", "melancholic", "sad", "nostalgic", "reflective",
  "chill", "relaxed", "dreamy", "energetic", "hype", "party", "triumphant", "motivational", "spiritual", "tense", "mysterious", "playful",
] as const;

export const SemanticTagsSchema = z.object({
  genre: z.enum(DSP_GENRES).nullable(),
  subGenres: z.array(z.string().min(2).max(40)).max(3).default([]),
  moods: z.array(z.enum(MOODS)).max(4).default([]),
  themes: z.array(z.string().min(2).max(40)).max(5).default([]),
  description: z.string().max(240).nullable().default(null),
  syncUseCases: z.array(z.string().min(2).max(60)).max(4).default([]),
});

export type SemanticTags = z.infer<typeof SemanticTagsSchema> & {
  source: "ai-suggestion";
  model: string;
  basedOn: string[];
  note: string;
};

export interface SemanticInput {
  title?: string | null;
  lyrics?: string | null;
  language?: string | null;
  bpm?: number | null;
  key?: string | null;
  tuning?: string | null;
  lufs?: number | null;
  energy?: string | null;
  brightnessHz?: number | null;
  lowEndHz?: number | null;
  bands?: { label: string; percent: number }[];
  instrumental?: boolean;
}

/** Pull the first JSON object out of a model reply (tolerates code fences). */
export function extractJsonObject(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(body.slice(start, end + 1));
  } catch {
    return null;
  }
}

export function buildSemanticPrompt(input: SemanticInput): { prompt: string; basedOn: string[] } {
  const basedOn: string[] = [];
  const facts: string[] = [];
  if (input.title) facts.push(`Title: ${input.title}`);
  if (input.bpm) { facts.push(`Tempo: ${input.bpm} BPM`); basedOn.push("tempo"); }
  if (input.key) { facts.push(`Key: ${input.key}`); basedOn.push("key"); }
  if (input.tuning) facts.push(`Tuning: ${input.tuning}`);
  if (input.lufs !== null && input.lufs !== undefined) { facts.push(`Integrated loudness: ${input.lufs} LUFS`); basedOn.push("loudness"); }
  if (input.energy) { facts.push(`Energy: ${input.energy}`); basedOn.push("energy"); }
  if (input.brightnessHz) facts.push(`Spectral centroid: ${input.brightnessHz} Hz`);
  if (input.lowEndHz) facts.push(`Strongest low-end frequency: ${input.lowEndHz} Hz`);
  if (input.bands?.length) { facts.push(`Energy by band: ${input.bands.map(b => `${b.label} ${b.percent}%`).join(", ")}`); basedOn.push("frequency balance"); }
  if (input.language) facts.push(`Lyric language: ${input.language}`);
  if (input.instrumental) facts.push("No vocals were detected (likely instrumental).");
  if (input.lyrics) { facts.push(`Lyrics (machine transcription):\n${input.lyrics.slice(0, 4000)}`); basedOn.push("lyrics"); }
  const prompt = [
    "You tag one song for a music catalogue. Use ONLY the facts below. Do not name artists, labels, streams or charts.",
    `Return one JSON object with keys: genre (one of: ${DSP_GENRES.join(", ")}; or null if the facts do not support one), subGenres (≤3), moods (≤4, from: ${MOODS.join(", ")}), themes (≤5 short lyric themes, empty if no lyrics), description (one neutral sentence about the sound and subject, no hype), syncUseCases (≤4 short placement ideas such as "late-night driving scene").`,
    "",
    facts.join("\n"),
  ].join("\n");
  return { prompt, basedOn };
}

/** Ask the model for tags; returns null when there is too little to go on or the reply does not validate. */
export async function suggestSemanticTags(input: SemanticInput, model: LanguageModel, modelLabel: string): Promise<SemanticTags | null> {
  const { prompt, basedOn } = buildSemanticPrompt(input);
  if (!basedOn.includes("lyrics") && basedOn.length < 3) return null;
  const result = await generateText({ model, prompt, maxOutputTokens: 500, temperature: 0.2, abortSignal: AbortSignal.timeout(20_000) });
  const parsed = SemanticTagsSchema.safeParse(extractJsonObject(result.text));
  if (!parsed.success) return null;
  return {
    ...parsed.data,
    source: "ai-suggestion",
    model: modelLabel,
    basedOn,
    note: "AI suggestion from the transcribed lyrics and measured audio features. Confirm or change before it goes on a release.",
  };
}
