"use client";

import { useState } from "react";
import { IconPlay } from "@/components/site/icons";

/**
 * YouTube "lite" embed: a thumbnail and a play button; the YouTube player (≈1 MB) loads only after
 * a click. Without JavaScript it is a plain link to the video on YouTube.
 */
export function VideoLite({ youtubeId, title, playLabel }: { youtubeId: string; title: string; playLabel: string }) {
  const [playing, setPlaying] = useState(false);
  const watchUrl = `https://www.youtube.com/watch?v=${youtubeId}`;
  return (
    <div className="relative aspect-video overflow-hidden rounded-card bg-inverse">
      {playing ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <a
          href={watchUrl}
          aria-label={playLabel}
          onClick={(e) => {
            e.preventDefault();
            setPlaying(true);
          }}
          className="group absolute inset-0 block"
        >
          {/* Third-party thumbnail, lazy and fixed-size: not worth routing through the image optimiser. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`} alt="" width={480} height={360} loading="lazy" decoding="async" className="h-full w-full object-cover" />
          <span className="tp-transition absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-on-accent shadow-raised group-hover:scale-105">
            <IconPlay width={28} height={28} />
          </span>
        </a>
      )}
    </div>
  );
}
