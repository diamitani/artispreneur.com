"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  X,
  SpeakerHigh,
  SpeakerSlash,
  Waveform,
  ArrowsOutSimple,
} from "@phosphor-icons/react";
import { CatalogTrack } from "./types";

interface AudioPlayerBarProps {
  track: CatalogTrack | null;
  onClose: () => void;
  onOpenPageView?: (track: CatalogTrack) => void;
}

export default function AudioPlayerBar({
  track,
  onClose,
  onOpenPageView,
}: AudioPlayerBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [audioSrc, setAudioSrc] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch signed audio stream URL whenever track changes
  useEffect(() => {
    // Stop the old recording before fetching the newly selected track.
    const previousAudio = audioRef.current;
    previousAudio?.pause();
    previousAudio?.removeAttribute("src");
    previousAudio?.load();
    setAudioSrc(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    if (!track) return;

    let isMounted = true;
    setLoading(true);
    setError(null);
    setCurrentTime(0);

    async function loadAudio() {
      try {
        const res = await fetch(`/api/catalog/audio/${track?.id}`);
        if (!res.ok) {
          throw new Error("Failed to load audio stream");
        }
        const data = await res.json();
        if (isMounted) {
          if (data.signedUrl) {
            setAudioSrc(data.signedUrl);
          } else {
            setError("Audio playback unavailable");
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Audio error");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadAudio();

    return () => {
      isMounted = false;
    };
  }, [track]);

  // Autoplay when source loads
  useEffect(() => {
    if (audioSrc && audioRef.current) {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  }, [audioSrc]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      if (!duration && audioRef.current.duration) {
        setDuration(audioRef.current.duration);
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (audioRef.current) {
      audioRef.current.volume = val;
      if (val === 0) setIsMuted(true);
      else setIsMuted(false);
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    if (isMuted) {
      audioRef.current.muted = false;
      setIsMuted(false);
    } else {
      audioRef.current.muted = true;
      setIsMuted(true);
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return "0:00";
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  if (!track) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-line/80 bg-elevated/95 px-4 py-3 shadow-2xl backdrop-blur-md transition sm:px-6">
      <audio
        ref={audioRef}
        src={audioSrc || undefined}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={() => {
          if (audioRef.current) setDuration(audioRef.current.duration);
        }}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onError={() => { setIsPlaying(false); setError("This audio could not be played. Try opening the track again."); }}
      />

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        {/* Track Info */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <Waveform className="h-6 w-6 animate-pulse" weight="duotone" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate font-display text-sm font-bold text-ink">
                {track.title}
              </p>
              {track.audio_format && (
                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-mono font-semibold uppercase text-ink-soft">
                  {track.audio_format}
                </span>
              )}
            </div>
            <p className="truncate text-xs text-ink-soft">
              {track.metadata?.artist || "Independent Artist"}
              {track.bpm ? ` • ${track.bpm} BPM` : ""}
              {track.musical_key ? ` • ${track.musical_key}` : ""}
            </p>
          </div>
        </div>

        {/* Player Controls & Scrubber */}
        <div className="flex flex-1 max-w-xl flex-col items-center gap-1.5 px-2">
          <div className="flex items-center gap-3">
            <button
              onClick={togglePlay}
              disabled={loading || Boolean(error)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white shadow-md transition hover:bg-brand-deep disabled:opacity-50"
              title={isPlaying ? "Pause" : "Play"}
            >
              {loading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : isPlaying ? (
                <Pause className="h-4 w-4" weight="fill" />
              ) : (
                <Play className="h-4 w-4 ml-0.5" weight="fill" />
              )}
            </button>
          </div>

          <div className="flex w-full items-center gap-2 text-[11px] text-ink-faint font-mono">
            <span className="w-10 text-right">{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || track.duration_seconds || 100}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-muted accent-brand"
            />
            <span className="w-10">
              {formatTime(duration || track.duration_seconds || 0)}
            </span>
          </div>
          {error && <span className="text-[11px] text-red-500">{error}</span>}
        </div>

        {/* Volume & Actions */}
        <div className="hidden sm:flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleMute}
              className="text-ink-soft hover:text-ink transition"
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted || volume === 0 ? (
                <SpeakerSlash className="h-4 w-4" />
              ) : (
                <SpeakerHigh className="h-4 w-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="h-1.5 w-16 cursor-pointer appearance-none rounded-lg bg-muted accent-brand"
            />
          </div>

          {onOpenPageView && (
            <button
              onClick={() => onOpenPageView(track)}
              className="inline-flex items-center gap-1 rounded-ap border border-line bg-card px-2.5 py-1.5 text-xs font-medium text-ink transition hover:border-brand/50 hover:text-brand"
              title="Open Track Page View"
            >
              <ArrowsOutSimple className="h-3.5 w-3.5" />
              <span>Details</span>
            </button>
          )}

          <button
            onClick={() => {
              if (audioRef.current) audioRef.current.pause();
              setIsPlaying(false);
              onClose();
            }}
            className="rounded-lg p-1.5 text-ink-faint hover:bg-muted hover:text-ink transition"
            title="Close Player"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
