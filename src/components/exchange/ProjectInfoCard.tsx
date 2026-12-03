import Link from "next/link";
import { CauseBanner } from "@/components/exchange/CauseBanner";
import { Chip } from "@/components/exchange/ExchangeShell";
import { StatusBadge } from "@/components/exchange/StatusBadge";
import { VerifiedDate } from "@/components/exchange/VerifiedDate";
import { CAUSE_AREA_LABELS } from "@/lib/sourced-projects/labels";
import type { ListingSummary } from "@/lib/sourced-projects/listings-api";
import { isStale } from "@/lib/sourced-projects/verification";

// A listing in the browse grid, built to the design's "Interactive card"
// component (364 x 222, 7px radius, #B8C7D8 border). On hover or keyboard
// focus the information panel slides up over the image to show a short
// description, like the component's Hover state.
export function ProjectInfoCard({ listing }: { listing: ListingSummary }) {
  const stale = isStale(listing.lastVerifiedAt);
  return (
    <Link
      href={`/exchange/${listing.id}`}
      title={listing.title}
      className="group border-x-line bg-x-card relative block h-222 overflow-hidden rounded-[7px] border outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus)"
    >
      {/* Listings have no photo yet; the cause-area banner stands in. */}
      <div className="border-x-image-line rounded-4 absolute inset-x-11 top-11 h-96 overflow-hidden border">
        <CauseBanner causeArea={listing.causeArea} className="h-full w-full" />
      </div>
      <span className="absolute top-19 left-19 z-10">
        <StatusBadge status={listing.status} />
      </span>

      <div className="bg-x-card absolute inset-x-1 top-108 bottom-1 rounded-[7px] px-13 pt-12 transition-[top] duration-200 ease-out group-hover:top-44 group-focus-visible:top-44 motion-reduce:transition-none">
        <h3 className="text-x-navy line-clamp-1 text-[20px] leading-[24px] font-[700]">
          {listing.title}
        </h3>
        <p className="text-x-ink mt-6 line-clamp-1 text-[12px] leading-[14px]">
          {listing.contact && <>{listing.contact.clientOrgName} | </>}
          {listing.sourcingChapter.name}
          {stale && (
            <>
              {" | "}
              <VerifiedDate lastVerifiedAt={listing.lastVerifiedAt} />
            </>
          )}
        </p>
        <p className="text-x-ink mt-10 line-clamp-2 text-[13px] leading-[17px] opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
          {listing.description}
        </p>
      </div>

      <div className="absolute bottom-14 left-13 z-10 flex gap-7">
        <Chip>{CAUSE_AREA_LABELS[listing.causeArea]}</Chip>
      </div>
    </Link>
  );
}
