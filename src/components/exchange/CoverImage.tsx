"use client";

import type { CauseArea } from "@prisma/client";
import { useState } from "react";
import { CauseBanner } from "@/components/exchange/CauseBanner";
import { cn } from "@/lib/utils";

// A listing's cover photo. Listings without one, or whose link doesn't load,
// show the cause-area banner instead.
export function CoverImage({
  src,
  causeArea,
  className,
}: {
  src: string | null;
  causeArea: CauseArea;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) {
    return <CauseBanner causeArea={causeArea} className={className} />;
  }
  return (
    // Links can point at any host, so next/image's allow-list doesn't fit.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className={cn("bg-x-sky object-cover", className)}
    />
  );
}
