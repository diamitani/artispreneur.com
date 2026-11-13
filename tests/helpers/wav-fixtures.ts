/** Synthetic PCM WAV fixtures for catalog/metadata tests (no binary files in git). */

export interface WavOptions {
  sampleRate?: number;
  seconds?: number;
  /** Optional LIST/INFO tags: INAM title, IART artist, IPRD album, IGNR genre, ICRD year. */
  info?: Record<string, string>;
}

function chunk(id: string, body: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.write(id, 0, "ascii");
  head.writeUInt32LE(body.length, 4);
  const pad = body.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0);
  return Buffer.concat([head, body, pad]);
}

export function makeWav(render: (t: number) => number, opts: WavOptions = {}): Buffer {
  const sampleRate = opts.sampleRate ?? 22050;
  const seconds = opts.seconds ?? 12;
  const frames = Math.floor(sampleRate * seconds);
  const pcm = Buffer.alloc(frames * 2);
  for (let i = 0; i < frames; i++) {
    const v = Math.max(-1, Math.min(1, render(i / sampleRate)));
    pcm.writeInt16LE(Math.round(v * 32767), i * 2);
  }
  const fmt = Buffer.alloc(16);
  fmt.writeUInt16LE(1, 0); // PCM
  fmt.writeUInt16LE(1, 2); // mono
  fmt.writeUInt32LE(sampleRate, 4);
  fmt.writeUInt32LE(sampleRate * 2, 8);
  fmt.writeUInt16LE(2, 12);
  fmt.writeUInt16LE(16, 14);
  const parts = [Buffer.from("WAVE", "ascii"), chunk("fmt ", fmt)];
  if (opts.info && Object.keys(opts.info).length) {
    const sub = Object.entries(opts.info).map(([k, v]) => chunk(k, Buffer.from(v + "\0", "utf8")));
    parts.push(chunk("LIST", Buffer.concat([Buffer.from("INFO", "ascii"), ...sub])));
  }
  parts.push(chunk("data", pcm));
  const body = Buffer.concat(parts);
  const riff = Buffer.alloc(8);
  riff.write("RIFF", 0, "ascii");
  riff.writeUInt32LE(body.length, 4);
  return Buffer.concat([riff, body]);
}

/** A click track: short decaying 1 kHz bursts on every beat, plus a quiet tonal bed. */
export function clickTrack(bpm: number, opts: WavOptions & { tones?: number[] } = {}): Buffer {
  const period = 60 / bpm;
  const tones = opts.tones ?? [];
  return makeWav((t) => {
    const phase = t % period;
    const click = phase < 0.03 ? Math.sin(2 * Math.PI * 1000 * t) * Math.exp(-phase * 120) * 0.8 : 0;
    const bed = tones.reduce((s, hz, i) => s + Math.sin(2 * Math.PI * hz * t) * (i === 0 ? 0.12 : 0.07), 0);
    return click + bed;
  }, opts);
}
