"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  CheckCircle,
  DownloadSimple,
  EnvelopeSimple,
  InstagramLogo,
  MusicNotes,
  Pause,
  Play,
  ShareNetwork,
  SpeakerHigh,
  SpeakerSimpleSlash,
  TiktokLogo,
  Waveform,
  YoutubeLogo,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export interface ArtistProfileProps {
  name?: string;
  genre?: string;
  city?: string;
  bio?: string;
  monthlyListeners?: string;
  listenersDelta?: string;
  avatarUrl?: string;
  coverUrl?: string;
  verified?: boolean;
  featuredTrack?: {
    title: string;
    duration: string;
    audioUrl?: string;
    coverUrl?: string;
  };
}

export default function ArtistPublicProfile({
  name = "Jay Rivers",
  genre = "R&B",
  city = "Chicago",
  bio = "Jay Rivers is a genre-blending R&B artist from Chicago whose music explores love, loss, and growth. With soulful vocals and raw storytelling, he creates songs that speak to the heart and soul.",
  monthlyListeners = "24.8K",
  listenersDelta = "+18%",
  verified = true,
  featuredTrack = {
    title: "Late Nights",
    duration: "3:42",
  },
}: ArtistProfileProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(84); // 1:24
  const [isMuted, setIsMuted] = useState(false);
  const [copied, setCopied] = useState(false);

  // Playback timer simulation
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentTime((prev) => (prev >= 222 ? 0 : prev + 1));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying]);

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remaining = sec % 60;
    return `${mins}:${remaining < 10 ? "0" : ""}${remaining}`;
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0d12] text-white font-sans pb-28">
      {/* 1. Hero Cover Banner */}
      <div className="relative h-72 sm:h-96 w-full overflow-hidden bg-gradient-to-b from-neutral-900 via-neutral-950 to-[#0d0d12]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-900/20 via-black/60 to-[#0d0d12]" />
        {/* City skyline subtle backdrop */}
        <div
          className="absolute inset-0 opacity-20 bg-cover bg-center mix-blend-luminosity"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1477959858617-67f30bc75b82?auto=format&fit=crop&w=1600&q=80')",
          }}
        />
        {/* Subtle grid texture */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]" />

        {/* Top bar with back / share */}
        <div className="relative z-10 mx-auto flex max-w-5xl items-center justify-between p-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-neutral-400 hover:text-white transition"
          >
            <span className="text-amber-500 font-bold">A</span> Artispreneur
          </Link>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-neutral-300 backdrop-blur hover:bg-white/10 transition"
          >
            <ShareNetwork className="h-3.5 w-3.5" />
            <span>{copied ? "Link Copied!" : "Share Profile"}</span>
          </button>
        </div>
      </div>

      {/* 2. Main Profile Content */}
      <div className="relative mx-auto max-w-5xl px-4 sm:px-6 -mt-24 sm:-mt-32 z-20">
        <div className="flex flex-col md:flex-row items-center md:items-end justify-between gap-6 pb-6 border-b border-white/10">
          <div className="flex flex-col sm:flex-row items-center sm:items-end gap-6 text-center sm:text-left">
            {/* Avatar with Gold Ring (Screen 6) */}
            <div className="relative h-32 w-32 sm:h-40 sm:w-40 shrink-0 overflow-hidden rounded-full border-4 border-amber-500/80 shadow-2xl bg-neutral-800">
              <div
                className="h-full w-full bg-cover bg-center"
                style={{
                  backgroundImage:
                    "url('https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80')",
                }}
              />
            </div>

            <div>
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  {name}
                </h1>
                {verified && (
                  <CheckCircle className="h-6 w-6 text-amber-500" weight="fill" />
                )}
              </div>
              <p className="mt-1 text-sm font-semibold tracking-wide text-neutral-400 uppercase">
                {genre} <span className="text-amber-500">|</span> {city}
              </p>

              {/* Monthly Listeners badge */}
              <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
                <Waveform className="h-3.5 w-3.5 text-amber-400" />
                <span>Monthly Listeners: {monthlyListeners}</span>
                <span className="text-emerald-400 font-bold">{listenersDelta}</span>
              </div>
            </div>
          </div>

          {/* Action CTAs: Book Me & Download EPK (Screen 6) */}
          <div className="flex items-center gap-3">
            <a
              href="mailto:booking@artispreneur.com?subject=Booking%20Inquiry%20-%20Jay%20Rivers"
              className="inline-flex items-center gap-2 rounded-ap bg-amber-500 px-6 py-2.5 text-sm font-bold text-black shadow-lg shadow-amber-500/20 hover:bg-amber-400 transition"
            >
              <EnvelopeSimple className="h-4 w-4" weight="bold" />
              <span>Book Me</span>
            </a>
            <button
              type="button"
              onClick={() => alert("Downloading verified EPK One-Sheet package...")}
              className="inline-flex items-center gap-2 rounded-ap border border-amber-500/60 bg-transparent px-5 py-2.5 text-sm font-semibold text-amber-400 hover:bg-amber-500/10 transition"
            >
              <DownloadSimple className="h-4 w-4" />
              <span>Download EPK</span>
            </button>
          </div>
        </div>

        {/* Bio and Social Icons */}
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          <div className="md:col-span-2 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-500">
              Artist Bio
            </h2>
            <p className="text-base leading-relaxed text-neutral-300">
              {bio}
            </p>

            {/* Social Links Row (Screen 6) */}
            <div className="pt-2 flex items-center gap-4 text-neutral-400">
              <a href="#" className="p-2 rounded-full hover:bg-white/10 hover:text-white transition" aria-label="Instagram">
                <InstagramLogo className="h-5 w-5" />
              </a>
              <a href="#" className="p-2 rounded-full hover:bg-white/10 hover:text-white transition" aria-label="TikTok">
                <TiktokLogo className="h-5 w-5" />
              </a>
              <a href="#" className="p-2 rounded-full hover:bg-white/10 hover:text-white transition" aria-label="YouTube">
                <YoutubeLogo className="h-5 w-5" />
              </a>
              <a href="#" className="p-2 rounded-full hover:bg-white/10 hover:text-white transition" aria-label="Spotify">
                <Waveform className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Quick Stats Panel */}
          <div className="rounded-ap border border-white/10 bg-white/5 p-6 backdrop-blur">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-4">
              Verified Industry Stats
            </h3>
            <div className="space-y-4 text-sm">
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-neutral-400">Primary Genre</span>
                <span className="font-semibold text-white">{genre}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-neutral-400">Home Market</span>
                <span className="font-semibold text-white">{city}</span>
              </div>
              <div className="flex justify-between border-b border-white/10 pb-2">
                <span className="text-neutral-400">Sync Status</span>
                <span className="font-semibold text-emerald-400">Pre-Cleared 100%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-400">Verified by</span>
                <span className="font-semibold text-amber-400">Artispreneur Press Team</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Sticky Bottom Audio Player Bar (Screen 6) */}
      <div className="fixed bottom-0 inset-x-0 z-50 border-t border-white/10 bg-neutral-950/95 backdrop-blur-md px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          {/* Left: Track Info & Thumbnail */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-500">
              <MusicNotes className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">
                {featuredTrack.title}
              </p>
              <p className="truncate text-xs text-neutral-400">
                {name}
              </p>
            </div>
          </div>

          {/* Center: Play/Pause & Scrubber */}
          <div className="flex flex-1 max-w-md flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying(!isPlaying)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500 text-black hover:bg-amber-400 transition"
              aria-label={isPlaying ? "Pause track" : "Play track"}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" weight="fill" />
              ) : (
                <Play className="h-4 w-4 ml-0.5" weight="fill" />
              )}
            </button>

            <div className="flex w-full items-center gap-2 text-[10px] text-neutral-400">
              <span>{formatSeconds(currentTime)}</span>
              <div
                className="relative h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full bg-white/20"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = (e.clientX - rect.left) / rect.width;
                  setCurrentTime(Math.floor(pct * 222));
                }}
              >
                <div
                  className="h-full bg-amber-500 transition-all"
                  style={{ width: `${(currentTime / 222) * 100}%` }}
                />
              </div>
              <span>{featuredTrack.duration}</span>
            </div>
          </div>

          {/* Right: Volume & Format */}
          <div className="hidden sm:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className="text-neutral-400 hover:text-white transition"
              aria-label="Toggle mute"
            >
              {isMuted ? (
                <SpeakerSimpleSlash className="h-4 w-4" />
              ) : (
                <SpeakerHigh className="h-4 w-4" />
              )}
            </button>
            <div className="h-1 w-16 rounded-full bg-white/20">
              <div
                className="h-full bg-neutral-400"
                style={{ width: isMuted ? "0%" : "70%" }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
