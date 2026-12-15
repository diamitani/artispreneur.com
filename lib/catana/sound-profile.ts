/**
 * Catana sound profile: the frequency side of a track, in Hz.
 *
 * Works on any decoded PCM (WAV directly, or MP3 / M4A / FLAC / OGG / video
 * soundtracks after ffmpeg decodes them, see ffmpeg.ts). Pure TypeScript and
 * deterministic: same samples, same numbers.
 *
 *   - Tuning reference: the A4 pitch the track is tuned to (440 Hz standard,
 *     432 Hz, or a detuned master), from the cents offset of spectral peaks.
 *   - Low end: the strongest sub-bass / bass frequency (808 and bass tuning)
 *     and the dominant frequency overall, each with its nearest note.
 *   - Brightness (spectral centroid) and roll-off (85% energy) in Hz.
 *   - Energy share per frequency band (sub, bass, low-mid, mid, high-mid,
 *     presence, air), in percent.
 *   - Peak level, crest factor and a short-term dynamic range.
 *   - Camelot wheel code for the detected key (DJ mixing).
 *
 * Every value is labelled as analysis. It describes the audio; it is never the
 * artist's claim and never overwrites a value the artist or the file tags gave.
 */
import { fftMagnitudes, type DecodedPcm } from "./pcm-analysis";

export interface FrequencyBand {
  id: "sub" | "bass" | "low_mid" | "mid" | "high_mid" | "presence" | "air";
  label: string;
  lowHz: number;
  highHz: number;
  /** Share of spectral energy in this band, 0..100. */
  percent: number;
}

export interface SoundProfile {
  /** Estimated A4 reference pitch in Hz (440 = standard). */
  tuningHz: number | null;
  /** Offset from A4 = 440 Hz in cents (-50..50). */
  tuningCents: number | null;
  /** 0..1, how consistently spectral peaks agree on the tuning. */
  tuningConfidence: number | null;
  /** "standard (A4 = 440 Hz)", "432 Hz", or "detuned (+18 cents)". */
  tuningLabel: string | null;
  /** Strongest frequency 25–150 Hz (the 808 / bass fundamental). */
  lowEndHz: number | null;
  lowEndNote: string | null;
  /** Strongest frequency 40–5000 Hz. */
  dominantHz: number | null;
  dominantNote: string | null;
  /** Spectral centroid (perceived brightness). */
  brightnessHz: number | null;
  /** Frequency below which 85% of the energy sits. */
  rolloffHz: number | null;
  bands: FrequencyBand[];
  /** Sample peak in dBFS. */
  peakDbfs: number | null;
  /** Peak-to-RMS ratio in dB (higher = more dynamic, lower = more compressed). */
  crestDb: number | null;
  /** Spread between loud and quiet passages (95th − 10th percentile of 400 ms RMS), dB. */
  dynamicRangeDb: number | null;
  /** 0..1 heuristic from loudness, density and high-frequency share. */
  energy: number | null;
  energyLabel: "low" | "medium" | "high" | null;
  method: string;
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

const BAND_DEFS: Omit<FrequencyBand, "percent">[] = [
  { id: "sub", label: "Sub-bass", lowHz: 20, highHz: 60 },
  { id: "bass", label: "Bass", lowHz: 60, highHz: 250 },
  { id: "low_mid", label: "Low mids", lowHz: 250, highHz: 500 },
  { id: "mid", label: "Mids", lowHz: 500, highHz: 2000 },
  { id: "high_mid", label: "High mids", lowHz: 2000, highHz: 4000 },
  { id: "presence", label: "Presence", lowHz: 4000, highHz: 6000 },
  { id: "air", label: "Air / brilliance", lowHz: 6000, highHz: 20000 },
];

/** Nearest equal-tempered note for a frequency (A4 = 440 Hz), e.g. "F1". */
export function noteForHz(hz: number): string | null {
  if (!Number.isFinite(hz) || hz <= 0) return null;
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  if (midi < 0 || midi > 127) return null;
  return `${NOTE_NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;
}

const CAMELOT_MAJOR: Record<string, string> = { B: "1B", "F#": "2B", "C#": "3B", "G#": "4B", "D#": "5B", "A#": "6B", F: "7B", C: "8B", G: "9B", D: "10B", A: "11B", E: "12B" };
const CAMELOT_MINOR: Record<string, string> = { "G#": "1A", "D#": "2A", "A#": "3A", F: "4A", C: "5A", G: "6A", D: "7A", A: "8A", E: "9A", B: "10A", "F#": "11A", "C#": "12A" };
const FLAT_TO_SHARP: Record<string, string> = { Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#", Cb: "B", Fb: "E" };

/**
 * Camelot code for a key such as "A minor", "Am", "F# major" or "Bb".
 * Returns null when the text is not a recognisable key.
 */
export function camelotFor(keyText: string | null | undefined): string | null {
  if (!keyText) return null;
  const m = keyText.trim().match(/^([A-Ga-g])([#b♯♭]?)\s*(major|maj|minor|min|m)?\b/i);
  if (!m) return null;
  let tonic = m[1].toUpperCase() + (m[2] === "♯" ? "#" : m[2] === "♭" ? "b" : m[2]);
  tonic = FLAT_TO_SHARP[tonic] ?? tonic;
  const q = (m[3] ?? "").toLowerCase();
  const minor = q === "m" || q.startsWith("min");
  return (minor ? CAMELOT_MINOR : CAMELOT_MAJOR)[tonic] ?? null;
}

function round(v: number, places = 0): number {
  const f = 10 ** places;
  return Math.round(v * f) / f;
}

/** Interpolated peak bin of a magnitude array between two bins. */
function peakIn(spec: Float64Array, lo: number, hi: number): number | null {
  let best = -1;
  let bin = -1;
  for (let k = Math.max(1, lo); k <= Math.min(spec.length - 2, hi); k++) {
    if (spec[k] > best) {
      best = spec[k];
      bin = k;
    }
  }
  if (bin < 0 || best <= 0) return null;
  const y0 = spec[bin - 1];
  const y1 = spec[bin];
  const y2 = spec[bin + 1];
  const denom = y0 - 2 * y1 + y2;
  const shift = denom !== 0 ? (0.5 * (y0 - y2)) / denom : 0;
  return bin + Math.max(-0.5, Math.min(0.5, shift));
}

/** Analyse decoded PCM for the frequency profile. Needs ≥ 3 s of audio. */
export function analyseSoundProfile(pcm: DecodedPcm): SoundProfile | null {
  const { samples, sampleRate } = pcm;
  if (samples.length < sampleRate * 3) return null;

  // Levels.
  let peak = 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
    sumSq += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sumSq / samples.length);
  const peakDbfs = peak > 0 ? round(20 * Math.log10(peak), 1) : null;
  const rmsDb = rms > 0 ? 20 * Math.log10(rms) : null;
  const crestDb = peakDbfs !== null && rmsDb !== null ? round(peakDbfs - rmsDb, 1) : null;

  // Short-term (400 ms) loudness spread.
  const block = Math.round(sampleRate * 0.4);
  const blockDb: number[] = [];
  for (let s = 0; s + block <= samples.length; s += block) {
    let acc = 0;
    for (let i = s; i < s + block; i++) acc += samples[i] * samples[i];
    const r = Math.sqrt(acc / block);
    if (r > 1e-5) blockDb.push(20 * Math.log10(r));
  }
  blockDb.sort((a, b) => a - b);
  const pct = (p: number) => blockDb[Math.min(blockDb.length - 1, Math.floor(p * blockDb.length))];
  const dynamicRangeDb = blockDb.length >= 5 ? round(pct(0.95) - pct(0.1), 1) : null;

  // Averaged power spectrum (8192-point Hann frames, up to 120 frames).
  const N = 8192;
  const frameCount = Math.min(120, Math.floor(samples.length / N));
  if (frameCount < 2) return null;
  const stride = Math.floor((samples.length - N) / Math.max(1, frameCount - 1)) || N;
  const window = new Float32Array(N);
  for (let i = 0; i < N; i++) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
  const buf = new Float32Array(N);
  const power = new Float64Array(N / 2 + 1);
  const binHz = sampleRate / N;
  // Tuning: weighted circular mean of each spectral peak's cents offset.
  let tunX = 0;
  let tunY = 0;
  let tunW = 0;
  let centroidSum = 0;
  let centroidFrames = 0;
  for (let f = 0; f < frameCount; f++) {
    const start = f * stride;
    for (let i = 0; i < N; i++) buf[i] = (samples[start + i] ?? 0) * window[i];
    const mags = fftMagnitudes(buf);
    let num = 0;
    let den = 0;
    let frameMax = 0;
    for (let k = 1; k < mags.length; k++) {
      power[k] += mags[k] * mags[k];
      num += k * binHz * mags[k];
      den += mags[k];
      if (mags[k] > frameMax) frameMax = mags[k];
    }
    if (den > 1e-9) {
      centroidSum += num / den;
      centroidFrames++;
    }
    // Strong tonal peaks between 100 and 2000 Hz.
    const lo = Math.ceil(100 / binHz);
    const hi = Math.floor(2000 / binHz);
    const floor = frameMax * 0.1;
    for (let k = Math.max(2, lo); k <= Math.min(mags.length - 2, hi); k++) {
      const m = mags[k];
      if (m < floor || m <= mags[k - 1] || m < mags[k + 1]) continue;
      const y0 = Math.log(mags[k - 1] + 1e-12);
      const y1 = Math.log(m + 1e-12);
      const y2 = Math.log(mags[k + 1] + 1e-12);
      const d = y0 - 2 * y1 + y2;
      const shift = d !== 0 ? (0.5 * (y0 - y2)) / d : 0;
      const hz = (k + Math.max(-0.5, Math.min(0.5, shift))) * binHz;
      const cents = 1200 * Math.log2(hz / 440);
      const offset = ((cents % 100) + 150) % 100 - 50; // -50..50
      const angle = (2 * Math.PI * offset) / 100;
      tunX += m * Math.cos(angle);
      tunY += m * Math.sin(angle);
      tunW += m;
    }
  }

  let tuningHz: number | null = null;
  let tuningCents: number | null = null;
  let tuningConfidence: number | null = null;
  let tuningLabel: string | null = null;
  if (tunW > 0) {
    const cents = (Math.atan2(tunY, tunX) * 100) / (2 * Math.PI);
    tuningConfidence = round(Math.hypot(tunX, tunY) / tunW, 2);
    if (tuningConfidence >= 0.2) {
      tuningCents = round(cents, 1);
      tuningHz = round(440 * 2 ** (cents / 1200), 1);
      if (Math.abs(tuningHz - 432) <= 1.5) tuningLabel = "432 Hz";
      else if (Math.abs(cents) <= 8) tuningLabel = "standard (A4 = 440 Hz)";
      else tuningLabel = `detuned (${cents > 0 ? "+" : ""}${Math.round(cents)} cents from 440 Hz)`;
    }
  }

  // Bands, roll-off, low end, dominant.
  let total = 0;
  for (let k = 1; k < power.length; k++) {
    const hz = k * binHz;
    if (hz >= 20 && hz <= 20000) total += power[k];
  }
  const bands: FrequencyBand[] = BAND_DEFS.map(b => {
    let e = 0;
    for (let k = Math.ceil(b.lowHz / binHz); k <= Math.min(power.length - 1, Math.floor(b.highHz / binHz)); k++) e += power[k];
    return { ...b, percent: total > 0 ? round((100 * e) / total, 1) : 0 };
  });
  let rolloffHz: number | null = null;
  if (total > 0) {
    let acc = 0;
    for (let k = 1; k < power.length; k++) {
      const hz = k * binHz;
      if (hz < 20) continue;
      acc += power[k];
      if (acc >= 0.85 * total) {
        rolloffHz = Math.round(hz);
        break;
      }
    }
  }
  const amp = new Float64Array(power.length);
  for (let k = 0; k < power.length; k++) amp[k] = Math.sqrt(power[k]);
  const lowBin = peakIn(amp, Math.ceil(25 / binHz), Math.floor(150 / binHz));
  const domBin = peakIn(amp, Math.ceil(40 / binHz), Math.floor(5000 / binHz));
  const lowEndHz = lowBin !== null ? round(lowBin * binHz, 1) : null;
  const dominantHz = domBin !== null ? round(domBin * binHz, 1) : null;

  // Energy heuristic: loudness (−30 → 0, −8 → 1 dBFS RMS), density (low crest
  // = dense), and how much of the energy is above 2 kHz.
  let energy: number | null = null;
  if (rmsDb !== null && crestDb !== null) {
    const loud = Math.max(0, Math.min(1, (rmsDb + 30) / 22));
    const dense = Math.max(0, Math.min(1, (20 - crestDb) / 12));
    const highShare = bands.filter(b => b.lowHz >= 2000).reduce((s, b) => s + b.percent, 0) / 100;
    const bright = Math.max(0, Math.min(1, highShare / 0.25));
    energy = round(0.55 * loud + 0.25 * dense + 0.2 * bright, 2);
  }

  return {
    tuningHz,
    tuningCents,
    tuningConfidence,
    tuningLabel,
    lowEndHz,
    lowEndNote: lowEndHz !== null ? noteForHz(lowEndHz) : null,
    dominantHz,
    dominantNote: dominantHz !== null ? noteForHz(dominantHz) : null,
    brightnessHz: centroidFrames ? Math.round(centroidSum / centroidFrames) : null,
    rolloffHz,
    bands,
    peakDbfs,
    crestDb,
    dynamicRangeDb,
    energy,
    energyLabel: energy === null ? null : energy >= 0.66 ? "high" : energy >= 0.4 ? "medium" : "low",
    method:
      "catana-sound-v1: averaged 8192-point Hann power spectrum; tuning from the weighted circular mean of tonal-peak cents offsets (100–2000 Hz); low end = strongest 25–150 Hz bin; roll-off at 85% energy; energy = heuristic of RMS, crest factor and >2 kHz share. Indicative analysis, not the artist's claim.",
  };
}
