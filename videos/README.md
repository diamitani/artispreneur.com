# Artispreneur Videos

Cleaned exports of the Artispreneur course and contract videos.

Source: the `mp4-exports-under-25mb` Google Drive folder
(https://drive.google.com/drive/folders/1707Em7FbDiXxXl_ggNVcjKXccu0lNocw).

| Folder | What's inside | Count |
|---|---|---|
| `courses/` | Academy course videos (2–4 min, 1080p/720p, 16:9) | 20 |
| `contracts/` | Contract breakdown videos (~76 s, 1080p, 16:9) | 21 |
| `brand/` | Artispreneur intro / logo sting (29 s) | 1 |

## What was cleaned

The picture is untouched (video stream copied bit-for-bit). Only the soundtrack changed:

1. **Background music lowered.** Each soundtrack was split into voice and music
   with [Demucs](https://github.com/facebookresearch/demucs) (`htdemucs`, two stems),
   then remixed with the music at 40% of its original level.
2. **Loudness normalized** to about **-16 LUFS** (true peak -1.5 dBFS), the
   standard level for YouTube, Instagram and TikTok. The originals sat around
   -24 LUFS, which played noticeably quiet next to other videos.

Every file was checked after processing: same length as the original and
integrated loudness between -15.8 and -16.9 LUFS.

## Re-running the cleanup

Needs `ffmpeg` and `pip install demucs`.

```bash
# for one file: split voice/music, then remix with quieter music
ffmpeg -i in.mp4 -vn -ac 2 -ar 44100 in.wav
python3 -m demucs --two-stems=vocals -n htdemucs -o stems in.wav
ffmpeg -i in.mp4 -i stems/htdemucs/in/vocals.wav -i stems/htdemucs/in/no_vocals.wav \
  -filter_complex "[2:a]volume=0.4[m];[1:a][m]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart out.mp4
```

Change `volume=0.4` to make the music quieter (`0.25`) or louder (`0.6`).
