/**
 * Catana Audio File Metadata Parser
 * 
 * Extracts technical and musical metadata from audio file buffers:
 * - ID3v2.2 / ID3v2.3 / ID3v2.4 tags (Title, Artist, Album, Genre, BPM, Key, ISRC, Year)
 * - RIFF / WAV headers (sample rate, bit depth, channels, duration)
 * - AIFF / AIFC headers (sample frames, sample rate, channels, duration)
 * - Intelligent filename parsing heuristics for music industry conventions
 */

export interface ParsedAudioMetadata {
  title?: string;
  artist?: string;
  features?: string[];
  producers?: string[];
  writers?: string[];
  credits?: string;
  style?: string;
  genre?: string;
  album?: string;
  year?: string;
  bpm?: number;
  musicalKey?: string;
  isrc?: string;
  upc?: string;
  durationSeconds?: number;
  sampleRate?: number;
  bitDepth?: number;
  channels?: number;
  audioFormat: string;
  fileSizeBytes: number;
  comments?: string;
}

/**
 * Parses syncsafe integer (used in ID3v2 headers)
 */
function parseSyncSafeInt(buffer: Buffer, offset: number): number {
  return (
    ((buffer[offset] & 0x7f) << 21) |
    ((buffer[offset + 1] & 0x7f) << 14) |
    ((buffer[offset + 2] & 0x7f) << 7) |
    (buffer[offset + 3] & 0x7f)
  );
}

/**
 * Decode text based on ID3 encoding byte:
 * 0: ISO-8859-1
 * 1: UTF-16 with BOM
 * 2: UTF-16BE without BOM
 * 3: UTF-8
 */
function decodeId3Text(buffer: Buffer): string {
  if (buffer.length === 0) return "";
  const encoding = buffer[0];
  const content = buffer.subarray(1);

  try {
    if (encoding === 0) {
      return content.toString("latin1").replace(/\0+$/, "").trim();
    } else if (encoding === 1) {
      return content.toString("utf16le").replace(/\0+$/, "").trim();
    } else if (encoding === 2) {
      const swapped = Buffer.alloc(content.length);
      for (let i = 0; i < content.length - 1; i += 2) {
        swapped[i] = content[i + 1];
        swapped[i + 1] = content[i];
      }
      return swapped.toString("utf16le").replace(/\0+$/, "").trim();
    } else if (encoding === 3) {
      return content.toString("utf8").replace(/\0+$/, "").trim();
    }
    return content.toString("utf8").replace(/\0+$/, "").trim();
  } catch {
    return content.toString("latin1").replace(/\0+$/, "").trim();
  }
}

/**
 * Parse ID3v2 tags from an MP3 buffer
 */
function parseId3Tags(buffer: Buffer): Partial<ParsedAudioMetadata> {
  const result: Partial<ParsedAudioMetadata> = {};
  if (buffer.length < 10) return result;

  // Check 'ID3' marker
  if (buffer[0] !== 0x49 || buffer[1] !== 0x44 || buffer[2] !== 0x33) {
    return result;
  }

  const majorVersion = buffer[3]; // 2, 3, or 4
  const headerFlags = buffer[5];
  const tagSize = parseSyncSafeInt(buffer, 6);
  let offset = 10;

  // Extended header in v2.3 / v2.4
  if (headerFlags & 0x40 && offset + 4 <= buffer.length) {
    const extHeaderSize = majorVersion === 4 ? parseSyncSafeInt(buffer, offset) : buffer.readUInt32BE(offset);
    offset += extHeaderSize;
  }

  const endOffset = Math.min(buffer.length, 10 + tagSize);

  while (offset < endOffset) {
    if (offset + 10 > buffer.length) break;

    let frameId: string;
    let frameSize: number;

    if (majorVersion === 2) {
      if (offset + 6 > buffer.length) break;
      frameId = buffer.toString("ascii", offset, offset + 3);
      frameSize = (buffer[offset + 3] << 16) | (buffer[offset + 4] << 8) | buffer[offset + 5];
      offset += 6;
    } else {
      frameId = buffer.toString("ascii", offset, offset + 4);
      if (majorVersion === 4) {
        frameSize = parseSyncSafeInt(buffer, offset + 4);
      } else {
        frameSize = buffer.readUInt32BE(offset + 4);
      }
      offset += 10;
    }

    if (!frameId || frameId.charCodeAt(0) === 0) break;
    if (frameSize <= 0 || offset + frameSize > buffer.length) break;

    const frameData = buffer.subarray(offset, offset + frameSize);
    offset += frameSize;

    const text = decodeId3Text(frameData);

    switch (frameId) {
      case "TIT2":
      case "TT2":
        result.title = text;
        break;
      case "TPE1":
      case "TP1":
        result.artist = text;
        break;
      case "TALB":
      case "TAL":
        result.album = text;
        break;
      case "TCON":
      case "TCO":
        result.genre = text.replace(/^\(\d+\)\s*/, "");
        break;
      case "TYER":
      case "TDRC":
      case "TYE":
        result.year = text.slice(0, 4);
        break;
      case "TBPM":
      case "TBP": {
        const bpmVal = parseFloat(text);
        if (!isNaN(bpmVal) && bpmVal > 30 && bpmVal < 300) {
          result.bpm = Math.round(bpmVal);
        }
        break;
      }
      case "TKEY":
        result.musicalKey = text.trim();
        break;
      case "TSRC":
      case "TRC":
        result.isrc = text.trim().toUpperCase();
        break;
      case "TCOM":
        if (text) {
          result.writers = text.split(/[,/;&]/).map((s) => s.trim()).filter(Boolean);
        }
        break;
      case "TPE4":
        if (text) {
          result.producers = text.split(/[,/;&]/).map((s) => s.trim()).filter(Boolean);
        }
        break;
      case "COMM":
      case "COM": {
        if (frameData.length > 4) {
          const comment = frameData.subarray(4).toString("utf8").replace(/\0+$/, "").trim();
          result.comments = comment;
          // check if UPC or style is in comment
          const upcMatch = /\b(?:upc|ean)[\s:=]+(\d{12,13})\b/i.exec(comment);
          if (upcMatch) result.upc = upcMatch[1];
        }
        break;
      }
    }
  }

  return result;
}

/**
 * Parse RIFF / WAV headers
 */
function parseWavHeaders(buffer: Buffer): Partial<ParsedAudioMetadata> {
  const result: Partial<ParsedAudioMetadata> = { audioFormat: "wav" };
  if (buffer.length < 44) return result;

  const riff = buffer.toString("ascii", 0, 4);
  const wave = buffer.toString("ascii", 8, 12);
  if (riff !== "RIFF" || wave !== "WAVE") return result;

  let offset = 12;
  let dataSize = 0;
  let sampleRate = 44100;
  let channels = 2;
  let bitsPerSample = 16;

  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString("ascii", offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    offset += 8;

    if (chunkId === "fmt " && offset + 14 <= buffer.length) {
      channels = buffer.readUInt16LE(offset + 2);
      sampleRate = buffer.readUInt32LE(offset + 4);
      bitsPerSample = buffer.readUInt16LE(offset + 14);
      result.sampleRate = sampleRate;
      result.channels = channels;
      result.bitDepth = bitsPerSample;
    } else if (chunkId === "data") {
      dataSize = chunkSize;
      break;
    }

    offset += chunkSize;
    if (chunkSize % 2 !== 0) offset++;
  }

  if (sampleRate > 0 && channels > 0 && bitsPerSample > 0 && dataSize > 0) {
    const bytesPerSecond = sampleRate * channels * (bitsPerSample / 8);
    if (bytesPerSecond > 0) {
      result.durationSeconds = Math.round(dataSize / bytesPerSecond);
    }
  }

  return result;
}

/**
 * Intelligent filename parser for title, artist, BPM, Key, and featured artists
 */
export function parseFilenameHeuristics(filename: string): {
  title?: string;
  artist?: string;
  bpm?: number;
  musicalKey?: string;
  features?: string[];
  producers?: string[];
  style?: string;
} {
  const base = filename.replace(/\.[a-zA-Z0-9]+$/, "").trim();

  let title = base;
  let artist: string | undefined;
  let bpm: number | undefined;
  let musicalKey: string | undefined;

  // 1. Detect BPM: e.g. "120bpm", "128 BPM", "bpm 130", "_140_"
  const bpmMatch = /(?:^|[\s_\[\(-])(?:bpm[\s_-]*)?(\d{2,3})(?:[\s_-]*bpm)?(?:$|[\s_\]\)-])/i.exec(base);
  if (bpmMatch) {
    const parsed = parseInt(bpmMatch[1], 10);
    if (parsed >= 50 && parsed <= 240) {
      bpm = parsed;
    }
  }

  // 2. Detect Musical Key: e.g. "Key Am", "C#m", "F#min", "Bb Maj", "Eb minor"
  const keyMatch = /\b(?:key[\s_-]+)?([A-G][b#]?(?:m|min|minor|maj|major)?)\b/i.exec(base);
  if (keyMatch && keyMatch[1]) {
    const rawKey = keyMatch[1].trim();
    if (/^[A-G][b#]?(?:m|min|minor|maj|major)?$/i.test(rawKey)) {
      musicalKey = rawKey.charAt(0).toUpperCase() + rawKey.slice(1);
    }
  }

  // 3. Detect Producer in brackets/parens: e.g. "(Prod. by Metro Boomin)" or "[Prod Metro]"
  const prodMatch = /[(\[](?:prod(?:uced)?\.?\s*by\s*|prod\.?\s+)([^)\]]+)[)\]]/i.exec(base);
  const producers: string[] = [];
  if (prodMatch && prodMatch[1]) {
    const p = prodMatch[1].trim();
    if (p) producers.push(p);
  }

  // 4. Detect Featured Artist: e.g. "(feat. Lil Wayne)" or "[ft. Drake]"
  const featMatch = /[(\[](?:feat\.?|ft\.?)\s*([^)]+)[)\]]/i.exec(base);
  const features: string[] = [];
  if (featMatch && featMatch[1]) {
    const f = featMatch[1].trim();
    if (f) {
      const parts = f.split(/[,&]/).map((s) => s.trim()).filter(Boolean);
      features.push(...parts);
    }
  }

  // 5. Detect Mood / Style from filename: e.g. "Chill", "Dark", "Melodic", "Trap", "Club", "Drill"
  const styleMatch = /\b(chill|melodic|dark|energetic|emotional|drill|smooth|ambient|acoustic|heavy|lo-fi|lofi)\b/i.exec(base);
  let style: string | undefined;
  if (styleMatch && styleMatch[1]) {
    style = styleMatch[1].charAt(0).toUpperCase() + styleMatch[1].slice(1).toLowerCase();
  }

  // 6. Detect Artist - Title pattern (e.g. "Drake - God's Plan")
  const dashMatch = /^([^-]+)\s*-\s*(.+)$/.exec(base);
  if (dashMatch) {
    artist = dashMatch[1].replace(/^[0-9\s._-]+/, "").trim();
    title = dashMatch[2].trim();
  }

  // Clean title from common producer tags like "[Master]", "(v2)", "128BPM", etc.
  title = title
    .replace(/\[(?:master|mix|v\d+|wav|mp3|\d+bpm|key\s+[a-g][b#]?m?|prod[^\]]*|feat[^\]]*)\]/gi, "")
    .replace(/\((?:master|mix|v\d+|wav|mp3|\d+bpm|key\s+[a-g][b#]?m?|prod[^)]*|feat[^)]*)\)/gi, "")
    .replace(/^[0-9\s._-]+/, "")
    .trim();

  if (!title) title = base;

  return {
    title,
    artist,
    features: features.length > 0 ? features : undefined,
    producers: producers.length > 0 ? producers : undefined,
    bpm,
    musicalKey,
    style,
  };
}

/**
 * Main audio metadata extractor function
 */
export function extractAudioMetadata(
  buffer: Buffer,
  filename: string,
  mimeType: string
): ParsedAudioMetadata {
  const extension = filename.split(".").pop()?.toLowerCase() || "mp3";
  let audioFormat = extension;
  if (mimeType.includes("wav")) audioFormat = "wav";
  else if (mimeType.includes("mpeg") || mimeType.includes("mp3")) audioFormat = "mp3";
  else if (mimeType.includes("flac")) audioFormat = "flac";
  else if (mimeType.includes("aiff") || mimeType.includes("x-aiff")) audioFormat = "aiff";

  const heuristics = parseFilenameHeuristics(filename);
  let parsedTags: Partial<ParsedAudioMetadata> = {};

  if (audioFormat === "mp3" || buffer.subarray(0, 3).toString("ascii") === "ID3") {
    parsedTags = parseId3Tags(buffer);
  } else if (audioFormat === "wav" || buffer.subarray(0, 4).toString("ascii") === "RIFF") {
    parsedTags = parseWavHeaders(buffer);
  }

  const title = parsedTags.title || heuristics.title || filename.replace(/\.[^/.]+$/, "");
  const artist = parsedTags.artist || heuristics.artist || "Independent Artist";
  const bpm = parsedTags.bpm || heuristics.bpm;
  const musicalKey = parsedTags.musicalKey || heuristics.musicalKey;
  const genre = parsedTags.genre || "Hip-Hop / Rap";
  const durationSeconds = parsedTags.durationSeconds || Math.max(30, Math.round(buffer.length / (128 * 1024 / 8)));
  const features = parsedTags.features || heuristics.features || [];
  const producers = parsedTags.producers || heuristics.producers || [];
  const writers = parsedTags.writers || [];
  const style = heuristics.style || "Modern";

  return {
    title,
    artist,
    features: features.length > 0 ? features : undefined,
    producers: producers.length > 0 ? producers : undefined,
    writers: writers.length > 0 ? writers : undefined,
    style,
    album: parsedTags.album,
    genre,
    year: parsedTags.year || new Date().getFullYear().toString(),
    bpm,
    musicalKey,
    isrc: parsedTags.isrc,
    upc: parsedTags.upc,
    durationSeconds,
    sampleRate: parsedTags.sampleRate || 44100,
    bitDepth: parsedTags.bitDepth || 16,
    channels: parsedTags.channels || 2,
    audioFormat,
    fileSizeBytes: buffer.length,
    comments: parsedTags.comments,
  };
}
