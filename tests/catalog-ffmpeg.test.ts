/** Catana ffmpeg bridge: parsers always; real decode/loudness/probe when an ffmpeg binary exists. */
import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { decodeToPcm, ffmpegPath, measureLoudness, parseEbur128Summary, parseFfmpegInfo, probeMedia, transcodeForTranscription } from "../lib/catana/ffmpeg";
import { analysePcm } from "../lib/catana/pcm-analysis";
import { analyseSoundProfile } from "../lib/catana/sound-profile";

test("parses the ebur128 summary", () => {
  const out = `[Parsed_ebur128_0 @ 0x1] t: 1 ... I: -30 LUFS\n[Parsed_ebur128_0 @ 0x1] Summary:\n\n  Integrated loudness:\n    I:          -9.4 LUFS\n    Threshold: -19.6 LUFS\n\n  Loudness range:\n    LRA:         5.2 LU\n    Threshold: -29.5 LUFS\n\n  True peak:\n    Peak:       -0.3 dBFS\n`;
  assert.deepEqual(parseEbur128Summary(out), { integratedLufs: -9.4, loudnessRangeLu: 5.2, truePeakDbtp: -0.3 });
});

test("parses ffmpeg stream info and container tags", () => {
  const info = `Input #0, mov,mp4,m4a,3gp,3g2,mj2, from 'clip.mp4':\n  Metadata:\n    major_brand     : isom\n    title           : Midnight Drive\n    artist          : Pat Dia\n  Duration: 00:03:21.50, start: 0.000000, bitrate: 2300 kb/s\n  Stream #0:0[0x1](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(progressive), 1920x1080 [SAR 1:1 DAR 16:9], 2000 kb/s, 29.97 fps, 29.97 tbr, 30k tbn (default)\n  Stream #0:1[0x2](und): Audio: aac (LC) (mp4a / 0x6134706D), 48000 Hz, stereo, fltp, 256 kb/s (default)\n`;
  const p = parseFfmpegInfo(info);
  assert.equal(p.durationSeconds, 202);
  assert.deepEqual(p.video, { codec: "h264", width: 1920, height: 1080, fps: 29.97 });
  assert.equal(p.audio?.sampleRate, 48000);
  assert.equal(p.audio?.channels, "stereo");
  assert.equal(p.tags.title, "Midnight Drive");
  assert.equal(p.tags.artist, "Pat Dia");
});

test("decodes, measures and probes a real music video with ffmpeg", async t => {
  const bin = await ffmpegPath();
  if (!bin) return t.skip("no ffmpeg binary in this environment");
  const dir = await mkdtemp(join(tmpdir(), "catana-ff-"));
  try {
    const mp4 = join(dir, "clip.mp4");
    const made = spawnSync(bin, ["-v", "error", "-y", "-f", "lavfi", "-i", "aevalsrc=0.6*sin(2*PI*1000*t)*lt(mod(t\\,0.5)\\,0.03)+0.25*sin(2*PI*220*t):s=44100:d=8", "-f", "lavfi", "-i", "color=c=black:s=320x240:r=25:d=8", "-shortest", "-metadata", "title=Night Ride", "-c:v", "mpeg4", "-c:a", "aac", mp4]);
    if (made.status !== 0) return t.skip("this ffmpeg build cannot encode the fixture");
    const probe = await probeMedia(mp4);
    assert.equal(probe?.hasVideo, true);
    assert.equal(probe?.video?.width, 320);
    assert.equal(probe?.tags.title, "Night Ride");
    const pcm = await decodeToPcm(mp4, { maxSeconds: 6 });
    assert.ok(pcm && pcm.samples.length > pcm.sampleRate * 5);
    const sound = analyseSoundProfile(pcm!);
    assert.ok(Math.abs((sound?.dominantHz ?? 0) - 220) < 3 || Math.abs((sound?.dominantHz ?? 0) - 1000) < 5, `dominant ${sound?.dominantHz}`);
    assert.equal(analysePcm(pcm!).feltBpm, 120, "the 2 Hz click survives AAC compression as 120 BPM");
    const loud = await measureLoudness(mp4);
    assert.ok(loud && loud.integratedLufs! < -10 && loud.integratedLufs! > -40);
    const mp3 = await transcodeForTranscription(mp4);
    assert.ok(mp3 && mp3.length > 1000 && mp3.length < 200_000);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
