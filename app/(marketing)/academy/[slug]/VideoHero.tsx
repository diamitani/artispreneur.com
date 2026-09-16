"use client";

import { useState } from "react";

interface VideoHeroProps {
  youtubeId: string;
  title: string;
  coverSrc: string;
}

/**
 * Branded cover facade over the YouTube embed. Shows the course's cover
 * art with a play button; clicking swaps in the real player (autoplay).
 * Keeps pages fast (no iframe until play) and every course visually distinct.
 */
export function VideoHero({ youtubeId, title, coverSrc }: VideoHeroProps) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="overflow-hidden rounded-ap border border-line bg-ink shadow-ap">
      <div className="aspect-video w-full">
        {playing ? (
          <iframe
            src={`https://www.youtube.com/embed/${youtubeId}?rel=0&autoplay=1`}
            title={`${title} — video`}
            className="size-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group relative block size-full text-left"
            aria-label={`Play ${title}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverSrc}
              alt=""
              className="size-full object-cover"
              loading="eager"
            />
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex size-20 items-center justify-center rounded-full bg-brand text-white shadow-ap transition-transform group-hover:scale-110">
                <svg
                  viewBox="0 0 24 24"
                  className="ml-1 size-8"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
