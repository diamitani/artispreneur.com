/**
 * Catana audio analysis for uncompressed PCM (WAV / AIFF bodies).
 *
 * Produces the Sound Summary inputs from Patrick's EPK spec v1.0 (Stage 3C):
 * tempo (with the "felt tempo" correction: > 130 BPM is halved), key + mode
 * with a confidence, brightness (spectral centroid, Hz), loudness (RMS dBFS)
 * and the analysed duration.
 *
 * Pure TypeScript, no native code and no network, so it runs on Vercel
 * functions, Cloudflare Workers and in tests. Compressed formats (MP3, AAC,
 * FLAC, OGG) are not decoded here; their BPM/key come from tags or from an
 * external analysis service (see docs: librosa in a sandbox, or a licensed API).
 * Every value is labelled as analysis, never as the artist's claim.
 */

export interface PcmAnalysis {
  analysedSeconds: number;
  /** Raw detected tempo before the felt-tempo correction. */
  detectedBpm: number | null;
  /** Felt tempo (detected > 130 halved), rounded to an integer. */
  feltBpm: number | null;
  key: string | null;
  mode: "major" | "minor" | null;
  /** 0..1 Pearson correlation with the winning key profile. < 0.60 = low. */
  keyConfidence: number | null;
  brightnessHz: number | null;
  rmsDbfs: number | null;
  method: string;
}

export interface DecodedPcm {
  sampleRate: number;
  channels: number;
  /** Mono mixdown in [-1, 1]. */
  samples: Float32Array;
}

const PITCH_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
// Krumhansl–Kessler key profiles.
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

/** Find a RIFF/WAVE chunk; returns [offset of chunk data, declared size]. */
function findRiffChunk(buf: Buffer, id: string): [number, number] | null {
  if (buf.length < 12 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") return null;
  let off = 12;
  while (off + 8 <= buf.length) {
    const cid = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (cid === id) return [off + 8, size];
    off += 8 + size + (size % 2);
  }
  return null;
}

/**
 * Decode the PCM body of a WAV buffer (16/24/32-bit integer or 32-bit float).
 * A truncated buffer (e.g. only the first few MB of a large master) decodes
 * whatever samples are present. Returns null for anything else.
 */
export function decodeWavPcm(buf: Buffer, maxSeconds = 60): DecodedPcm | null {
  const fmt = findRiffChunk(buf, "fmt ");
  const data = findRiffChunk(buf, "data");
  if (!fmt || !data) return null;
  const [fo] = fmt;
  if (fo + 16 > buf.length) return null;
  let format = buf.readUInt16LE(fo);
  const channels = buf.readUInt16LE(fo + 2);
  const sampleRate = buf.readUInt32LE(fo + 4);
  const bits = buf.readUInt16LE(fo + 14);
  if (format === 0xfffe && fo + 26 <= buf.length) format = buf.readUInt16LE(fo + 24); // WAVE_FORMAT_EXTENSIBLE
  if (!channels || !sampleRate || sampleRate > 384000) return null;
  const isFloat = format === 3;
  if (!(format === 1 || isFloat)) return null;
  const bytesPer = bits / 8;
  if (![2, 3, 4].includes(bytesPer)) return null;
  const [dataStart, dataSize] = data;
  const available = Math.min(dataSize, buf.length - dataStart);
  const frameBytes = bytesPer * channels;
  let frames = Math.floor(available / frameBytes);
  frames = Math.min(frames, Math.floor(sampleRate * maxSeconds));
  if (frames <= 0) return null;
  const out = new Float32Array(frames);
  for (let i = 0; i < frames; i++) {
    let acc = 0;
    for (let c = 0; c < channels; c++) {
      const p = dataStart + i * frameBytes + c * bytesPer;
      let v: number;
      if (isFloat && bytesPer === 4) v = buf.readFloatLE(p);
      else if (bytesPer === 2) v = buf.readInt16LE(p) / 32768;
      else if (bytesPer === 3) v = buf.readIntLE(p, 3) / 8388608;
      else v = buf.readInt32LE(p) / 2147483648;
      acc += v;
    }
    out[i] = acc / channels;
  }
  return { sampleRate, channels, samples: out };
}

/** Iterative radix-2 FFT, in place. Returns magnitudes for bins 0..n/2. */
export function fftMagnitudes(input: Float32Array): Float32Array {
  const n = input.length;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) re[i] = input[i];
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ar = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const ai = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k + len / 2] = re[i + k] - ar;
        im[i + k + len / 2] = im[i + k] - ai;
        re[i + k] += ar;
        im[i + k] += ai;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = ncr;
      }
    }
  }
  const mags = new Float32Array(n / 2 + 1);
  for (let i = 0; i <= n / 2; i++) mags[i] = Math.hypot(re[i], im[i]);
  return mags;
}

function pearson(a: number[], b: number[]): number {
  const n = a.length;
  const ma = a.reduce((s, x) => s + x, 0) / n;
  const mb = b.reduce((s, x) => s + x, 0) / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (let i = 0; i < n; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  return da && db ? num / Math.sqrt(da * db) : 0;
}

/** Estimate tempo from an onset-strength envelope by autocorrelation (60–200 BPM). */
function estimateTempo(samples: Float32Array, sampleRate: number): number | null {
  // A nearly constant energy envelope has no supported pulse. Otherwise tiny
  // quantization/windowing differences in a steady sine can win autocorrelation.
  const energyBlock = Math.max(1, Math.round(sampleRate * 0.05));
  const energies: number[] = [];
  for (let start = 0; start + energyBlock <= samples.length; start += energyBlock) {
    let sum = 0;
    for (let i = start; i < start + energyBlock; i++) sum += samples[i] ** 2;
    energies.push(Math.sqrt(sum / energyBlock));
  }
  const meanEnergy = energies.reduce((s, x) => s + x, 0) / Math.max(1, energies.length);
  const variance = energies.reduce((s, x) => s + (x - meanEnergy) ** 2, 0) / Math.max(1, energies.length);
  if (meanEnergy < 1e-6 || Math.sqrt(variance) / meanEnergy < 0.01) return null;
  const hop = Math.max(64, Math.round(sampleRate / 172)); // ~172 envelope frames per second
  // Spectral flux on log magnitudes (~46 ms Hann frames): sustained tones have
  // steady magnitudes and produce no flux, so chords and beating between notes
  // cannot masquerade as a pulse; drums, plucks and note attacks do.
  let size = 256;
  while (size < sampleRate * 0.046) size <<= 1;
  const frames = Math.floor((samples.length - size) / hop);
  if (frames < 200) return null; // need a few seconds
  const window = new Float32Array(size);
  for (let i = 0; i < size; i++) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1));
  const buf = new Float32Array(size);
  let prev: Float32Array | null = null;
  const raw = new Float64Array(frames);
  for (let f = 0; f < frames; f++) {
    const s0 = f * hop;
    for (let i = 0; i < size; i++) buf[i] = samples[s0 + i] * window[i];
    const mags = fftMagnitudes(buf);
    for (let k = 0; k < mags.length; k++) mags[k] = Math.log1p(100 * mags[k]);
    if (prev) {
      let flux = 0;
      for (let k = 1; k < mags.length; k++) {
        const d = mags[k] - prev[k];
        if (d > 0) flux += d;
      }
      raw[f] = flux;
    }
    prev = mags;
  }
  // Smooth the onset envelope (~30 ms) so tonal beating / aliasing cannot
  // masquerade as a pulse, then remove the mean.
  const onset = new Float64Array(frames);
  const half = 3;
  for (let f = 0; f < frames; f++) {
    let s = 0;
    let n = 0;
    for (let k = -half; k <= half; k++) {
      const j = f + k;
      if (j >= 0 && j < frames) {
        s += raw[j];
        n++;
      }
    }
    onset[f] = s / n;
  }
  const mean = onset.reduce((s, x) => s + x, 0) / frames;
  for (let f = 0; f < frames; f++) onset[f] -= mean;
  const fps = sampleRate / hop;
  const minLag = Math.floor((fps * 60) / 200);
  const maxLag = Math.ceil((fps * 60) / 50);
  const ac = new Float64Array(2 * maxLag + 3);
  for (let lag = 1; lag < ac.length && lag < frames; lag++) {
    let s = 0;
    for (let f = 0; f + lag < frames; f++) s += onset[f] * onset[f + lag];
    ac[lag] = s / (frames - lag);
  }
  // Comb score (period + its double) with a log-normal prior around 120 BPM,
  // the standard trick to pick the beat level rather than a sub-beat.
  let best = -Infinity;
  let bestLag = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    const bpm = (60 * fps) / lag;
    const prior = Math.exp(-0.5 * (Math.log2(bpm / 120) / 1.0) ** 2);
    const score = (ac[lag] + 0.5 * (ac[2 * lag] ?? 0)) * prior;
    if (score > best) {
      best = score;
      bestLag = lag;
    }
  }
  if (!bestLag || best <= 0) return null;
  // Parabolic interpolation around the peak for sub-frame precision.
  const y0 = ac[bestLag - 1] ?? ac[bestLag];
  const y1 = ac[bestLag];
  const y2 = ac[bestLag + 1] ?? ac[bestLag];
  const denom = y0 - 2 * y1 + y2;
  const shift = denom !== 0 ? (0.5 * (y0 - y2)) / denom : 0;
  const lag = bestLag + Math.max(-0.5, Math.min(0.5, shift));
  return (60 * fps) / lag;
}

/** Analyse decoded PCM. Deterministic: same samples → same numbers. */
export function analysePcm(pcm: DecodedPcm): PcmAnalysis {
  const { samples, sampleRate } = pcm;
  const analysedSeconds = Math.round((samples.length / sampleRate) * 10) / 10;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) sumSq += samples[i] * samples[i];
  const rms = Math.sqrt(sumSq / Math.max(1, samples.length));
  const rmsDbfs = rms > 0 ? Math.round(20 * Math.log10(rms) * 10) / 10 : null;

  // Spectral frames (up to 240, evenly spaced) for brightness + chroma.
  const N = 4096;
  const frameCount = Math.min(240, Math.floor(samples.length / N));
  const chroma = new Array(12).fill(0);
  let centroidSum = 0;
  let centroidFrames = 0;
  if (frameCount > 0) {
    const stride = Math.floor((samples.length - N) / Math.max(1, frameCount - 1)) || N;
    const window = new Float32Array(N);
    for (let i = 0; i < N; i++) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1));
    const buf = new Float32Array(N);
    for (let f = 0; f < frameCount; f++) {
      const start = f * stride;
      for (let i = 0; i < N; i++) buf[i] = (samples[start + i] ?? 0) * window[i];
      const mags = fftMagnitudes(buf);
      let num = 0;
      let den = 0;
      for (let k = 1; k < mags.length; k++) {
        const hz = (k * sampleRate) / N;
        num += hz * mags[k];
        den += mags[k];
        if (hz >= 55 && hz <= 2000) {
          const midi = 69 + 12 * Math.log2(hz / 440);
          const pc = ((Math.round(midi) % 12) + 12) % 12;
          chroma[pc] += mags[k] * mags[k];
        }
      }
      if (den > 1e-9) {
        centroidSum += num / den;
        centroidFrames++;
      }
    }
  }
  const brightnessHz = centroidFrames ? Math.round(centroidSum / centroidFrames) : null;

  let key: string | null = null;
  let mode: "major" | "minor" | null = null;
  let keyConfidence: number | null = null;
  const chromaTotal = chroma.reduce((s, x) => s + x, 0);
  // One pitch cannot establish major/minor. Require at least three materially
  // represented pitch classes before correlating against a harmonic profile.
  if (chromaTotal > 0 && chroma.filter(v => v / chromaTotal >= 0.05).length >= 3) {
    let best = -2;
    for (let tonic = 0; tonic < 12; tonic++) {
      const rotated = chroma.map((_, i) => chroma[(i + tonic) % 12]);
      const maj = pearson(rotated, MAJOR_PROFILE);
      const min = pearson(rotated, MINOR_PROFILE);
      if (maj > best) {
        best = maj;
        key = PITCH_NAMES[tonic];
        mode = "major";
      }
      if (min > best) {
        best = min;
        key = PITCH_NAMES[tonic];
        mode = "minor";
      }
    }
    keyConfidence = Math.round(Math.max(0, best) * 100) / 100;
  }

  const detected = estimateTempo(samples, sampleRate);
  const detectedBpm = detected ? Math.round(detected * 10) / 10 : null;
  const feltBpm = detected ? Math.round(detected > 130 ? detected / 2 : detected) : null;

  return {
    analysedSeconds,
    detectedBpm,
    feltBpm,
    key,
    mode,
    keyConfidence,
    brightnessHz,
    rmsDbfs,
    method:
      "catana-pcm-v2: energy-variation-gated onset autocorrelation tempo (felt tempo: > 130 BPM halved), Krumhansl–Kessler key profiles over a 55–2000 Hz chroma, mean spectral centroid, RMS. Indicative analysis, not the artist's claim.",
  };
}

/** Convenience: decode + analyse a WAV buffer, or null when it is not PCM WAV. */
export function analyseWav(buf: Buffer, maxSeconds = 60): PcmAnalysis | null {
  const pcm = decodeWavPcm(buf, maxSeconds);
  if (!pcm || pcm.samples.length < pcm.sampleRate * 3) return null;
  return analysePcm(pcm);
}
