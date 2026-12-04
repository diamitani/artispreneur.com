"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "@phosphor-icons/react";
import { YOUTUBE_PLAY_EVENT } from "@/components/marketing/YouTubeFacade";

/**
 * Homepage hero background: a looping turntable video plus "Sunshine" by
 * Pat Dia playing softly underneath.
 *
 * Browsers block audio until the visitor interacts with the page, so we try
 * to start the song right away and, if the browser says no, start it on the
 * visitor's first click, tap, or key press. A visible toggle lets anyone turn
 * it off, and that choice is remembered on this device.
 */

const SOUND_PREF_KEY = "ap-hero-sound";
const TARGET_VOLUME = 0.18; // "softly" (0 = silent, 1 = full volume)
const FADE_MS = 1800;

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

export function HeroBackdrop() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  // Volume runs through a Web Audio gain node: iPhones ignore `audio.volume`
  // set from code, so this is the only way to keep the song soft everywhere.
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const pauseTimerRef = useRef<number | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const ensureAudioGraph = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || ctxRef.current) return;
    const Ctx = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
    if (!Ctx) return; // very old browser: fall back to the element's own volume
    const ctx = new Ctx();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
    ctxRef.current = ctx;
    gainRef.current = gain;
  }, []);

  const fadeTo = useCallback((target: number) => {
    const ctx = ctxRef.current;
    const gain = gainRef.current;
    if (ctx && gain) {
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(target, now + FADE_MS / 1000);
    } else if (audioRef.current) {
      audioRef.current.volume = target;
    }
  }, []);

  const startSound = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return false;
    if (pauseTimerRef.current) window.clearTimeout(pauseTimerRef.current);
    ensureAudioGraph();
    try {
      // Before the visitor interacts, some browsers leave resume() waiting
      // forever instead of refusing, so stop waiting after a moment.
      const resumed = ctxRef.current?.resume();
      if (resumed) await Promise.race([resumed, new Promise((r) => window.setTimeout(r, 400))]);
      await audio.play();
    } catch {
      return false; // blocked until the visitor interacts
    }
    if (ctxRef.current && ctxRef.current.state !== "running") {
      audio.pause(); // audio graph still locked: wait for a click or tap
      return false;
    }
    setSoundOn(true);
    fadeTo(TARGET_VOLUME);
    return true;
  }, [ensureAudioGraph, fadeTo]);

  const stopSound = useCallback(() => {
    setSoundOn(false);
    fadeTo(0);
    pauseTimerRef.current = window.setTimeout(() => audioRef.current?.pause(), FADE_MS);
  }, [fadeTo]);

  // Try to start the song when the page loads (unless the visitor turned it off before).
  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(motionQuery.matches);
    if (motionQuery.matches) videoRef.current?.pause();

    let pref: string | null = null;
    try {
      pref = window.localStorage.getItem(SOUND_PREF_KEY);
    } catch {
      /* storage unavailable: treat as no preference */
    }
    if (pref === "off") return;

    // Browsers only allow sound after a click, tap, or key press, so listen
    // for the first one. Clicks on the sound button are handled by the button.
    const events = ["pointerdown", "keydown", "touchstart"] as const;
    const removeListeners = () => events.forEach((e) => window.removeEventListener(e, onFirstInteraction));
    const onFirstInteraction = (e: Event) => {
      if (buttonRef.current?.contains(e.target as Node)) return;
      removeListeners();
      if (audioRef.current?.paused) void startSound();
    };
    events.forEach((e) => window.addEventListener(e, onFirstInteraction));

    void startSound().then((started) => {
      if (started) removeListeners();
    });

    return removeListeners;
  }, [startSound]);

  // Pause the song while the tab is hidden; resume when the visitor comes back.
  useEffect(() => {
    const onVisibility = () => {
      const audio = audioRef.current;
      if (!audio || !soundOn) return;
      if (document.hidden) audio.pause();
      else void audio.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [soundOn]);

  // When a visitor starts the film, fade the song out (without saving "off",
  // so it still greets them as usual next visit).
  useEffect(() => {
    const onVideoPlay = () => {
      if (soundOn) stopSound();
    };
    window.addEventListener(YOUTUBE_PLAY_EVENT, onVideoPlay);
    return () => window.removeEventListener(YOUTUBE_PLAY_EVENT, onVideoPlay);
  }, [soundOn, stopSound]);

  const toggleSound = () => {
    if (soundOn) {
      stopSound();
      try {
        window.localStorage.setItem(SOUND_PREF_KEY, "off");
      } catch {}
    } else {
      try {
        window.localStorage.setItem(SOUND_PREF_KEY, "on");
      } catch {}
      void startSound();
    }
  };

  return (
    <>
      <div className="absolute inset-0" aria-hidden="true">
        <video
          ref={videoRef}
          className="h-full w-full object-cover object-[50%_62%]"
          autoPlay={!reducedMotion}
          muted
          loop
          playsInline
          preload="auto"
          poster="/videos/hero-turntable-poster.jpg"
        >
          <source src="/videos/hero-turntable.webm" type="video/webm" />
          <source src="/videos/hero-turntable.mp4" type="video/mp4" />
        </video>
        {/* Ledgerly look: wash the footage into a soft white/mint backdrop so the
            dark headline stays readable on every screen size. */}
        <div className="absolute inset-0 bg-white/85" />
        <div className="absolute inset-0 bg-gradient-to-b from-white/70 via-emerald-50/40 to-white" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_10%,rgba(52,211,153,0.28)_0%,transparent_55%),radial-gradient(ellipse_at_85%_15%,rgba(129,140,248,0.22)_0%,transparent_55%)]" />
      </div>

      <audio ref={audioRef} src="/audio/sunshine.mp3" loop preload="auto" />

      {/* Sunshine pill (modelled on the reference page): crimson play/pause circle, gold equalizer, title + status. */}
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleSound}
        aria-pressed={soundOn}
        aria-label={soundOn ? "Turn off Sunshine by Pat Dia" : "Play Sunshine by Pat Dia"}
        className="absolute bottom-5 right-5 z-20 inline-flex items-center gap-3 rounded-full border border-line bg-white/90 py-1.5 pl-1.5 pr-5 text-left shadow-ap-lg backdrop-blur-md transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ap-brand)] sm:bottom-8 sm:right-8"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand text-white shadow-sm">
          {soundOn ? <Pause className="h-4 w-4" weight="fill" /> : <Play className="h-4 w-4" weight="fill" />}
        </span>
        <span className={`hv-eq ${soundOn ? "hv-eq-on" : ""}`} aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-semibold text-ink">Sunshine</span>
          <span className="block text-xs text-ink-faint">{soundOn ? "Pat Dia" : "Click to play"}</span>
        </span>
      </button>
    </>
  );
}
