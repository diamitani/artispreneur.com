"""Audio analysis: preview URLs in, sound_rows + waveform out. Deterministic signal processing, no LLM.

Input item: {"track": "Go West Young Man", "url": "https://.../preview.m4a", "wave": true (optional, one item)}
Output: {"sound_rows": [{track, key, key_conf, bpm_detected, bpm_felt, centroid, rms}], "wave": [96 floats]}
Needs ffmpeg on PATH and librosa. Previews are ~30 s, so results are indicative.
"""
import subprocess, tempfile, os, urllib.request
import numpy as np, librosa

PC = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
MAJ = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MIN = np.array([6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])
ALLOWED_HOSTS = ("audio-ssl.itunes.apple.com", "p.scdn.co")  # preview CDNs only

def _fetch(url, dst):
    host = url.split("/")[2] if "://" in url else ""
    if url.startswith("file://"):
        if os.environ.get("EPK_ALLOW_FILE") != "1":
            raise ValueError("file:// is disabled")
        src = url[7:]
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-ac", "1", "-ar", "22050", dst], check=True)
        return
    if host not in ALLOWED_HOSTS:
        raise ValueError(f"host not allowed: {host}")
    raw = dst + ".src"
    urllib.request.urlretrieve(url, raw)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", raw, "-ac", "1", "-ar", "22050", dst], check=True)
    os.remove(raw)

def analyze_one(track, wav):
    y, sr = librosa.load(wav, sr=22050, mono=True)
    tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
    bpm = float(np.atleast_1d(tempo)[0])
    chroma = librosa.feature.chroma_cqt(y=y, sr=sr).mean(axis=1)
    best = (-2.0, "")
    for i in range(12):
        for mode, prof in (("major", MAJ), ("minor", MIN)):
            c = float(np.corrcoef(chroma, np.roll(prof, i))[0, 1])
            if c > best[0]:
                best = (c, f"{PC[i]} {mode}")
    return {
        "track": track, "key": best[1], "key_conf": round(best[0], 2),
        "bpm_detected": round(bpm, 1), "bpm_felt": round(bpm / 2 if bpm > 130 else bpm, 1),  # assumption: halve double-time
        "centroid": round(float(librosa.feature.spectral_centroid(y=y, sr=sr).mean())),
        "rms": round(float(librosa.feature.rms(y=y).mean()), 3),
    }, y

def wave_bars(y, n=96):
    a = np.array([s.max() for s in np.array_split(np.abs(y), n)])
    return [round(float(x), 3) for x in a / a.max()]

def analyze(items):
    rows, wave = [], []
    with tempfile.TemporaryDirectory() as tmp:
        for i, it in enumerate(items):
            wav = os.path.join(tmp, f"{i}.wav")
            _fetch(it["url"], wav)
            row, y = analyze_one(it["track"], wav)
            rows.append(row)
            if it.get("wave") and not wave:
                wave = wave_bars(y)
    return {"sound_rows": rows, "wave": wave}
