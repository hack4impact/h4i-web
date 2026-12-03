"use client";

import { useState } from "react";
import { Maximize2 } from "lucide-react";

export function DetailImage({
  src,
  alt,
  className,
  fallback = "Image unavailable",
}: {
  src: string;
  alt: string;
  className?: string;
  fallback?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (failedSrc === src)
    return <span className="text-x-ink/70">{fallback}</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailedSrc(src)}
    />
  );
}
export function DetailMedia({ src, index }: { src: string; index: number }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const isVideo = /\.(mp4|webm)(?:[?#]|$)/i.test(src);
  return (
    <figure className="border-x-line bg-x-card overflow-hidden rounded-[7px] border">
      {isVideo ? (
        failedSrc === src ? (
          <p className="text-x-ink/70 p-20">
            Video unavailable. You can try opening the original below.
          </p>
        ) : (
          <video
            src={src}
            onError={() => setFailedSrc(src)}
            controls
            preload="metadata"
            className="bg-x-sky aspect-video w-full"
            aria-label={`Project video ${index + 1}`}
          />
        )
      ) : (
        <DetailImage
          src={src}
          alt={`Project photo ${index + 1}`}
          className="bg-x-sky aspect-video w-full object-contain"
        />
      )}
      <figcaption className="px-12 py-10 text-[13px]">
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${isVideo ? "video" : "photo"} ${index + 1} full size`}
          className="text-x-navy inline-flex items-center gap-6 underline-offset-2 hover:underline"
        >
          Open full size
          <Maximize2 size={13} aria-hidden="true" />
        </a>
      </figcaption>
    </figure>
  );
}
