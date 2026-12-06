"use client";

import { useState } from "react";
import { Play } from "@phosphor-icons/react";

/** Fired on window when a visitor starts a video, so page music can fade out. */
export const YOUTUBE_PLAY_EVENT = "ap-video-play";

/**
 * Click-to-load YouTube embed. Shows YouTube's own thumbnail until the visitor
 * presses play, so the page loads no YouTube scripts or cookies up front.
 * Uses the privacy-enhanced youtube-nocookie.com domain.
 */
export default function YouTubeFacade({
  videoId,
  title,
  className = "",
}: {
  videoId: string;
  title: string;
  className?: string;
}) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className={`relative aspect-video w-full bg-[#0f172a] ${className}`}>
      {playing ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            // Lets background music elsewhere on the page (hero "Sunshine") get out of the way.
            window.dispatchEvent(new Event(YOUTUBE_PLAY_EVENT));
            setPlaying(true);
          }}
          aria-label={`Play video: ${title}`}
          className="group absolute inset-0 h-full w-full"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`}
            // Not every video has a full-size thumbnail; fall back to the standard one.
            onError={(e) => {
              const img = e.currentTarget;
              if (!img.src.endsWith("/hqdefault.jpg")) img.src = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
            }}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
          <span className="absolute inset-0 bg-black/25 transition-colors group-hover:bg-black/10" />
          <span className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand text-white shadow-ap transition-transform group-hover:scale-110 sm:h-20 sm:w-20">
            <Play weight="fill" className="ml-1 h-7 w-7 sm:h-9 sm:w-9" />
          </span>
        </button>
      )}
    </div>
  );
}
