import Link from "next/link";
import { CauseBanner } from "@/components/exchange/CauseBanner";
import { Chip } from "@/components/exchange/ExchangeShell";
import { StatusBadge } from "@/components/exchange/StatusBadge";
import { VerifiedDate } from "@/components/exchange/VerifiedDate";
import { CAUSE_AREA_LABELS, formatDate } from "@/lib/sourced-projects/labels";
import type { ListingSummary } from "@/lib/sourced-projects/listings-api";

// A listing in the browse grid, laid out like the design's project card: cover
// with the status on it, then title, who it's for, and tags.
export function ProjectInfoCard({ listing }: { listing: ListingSummary }) {
  return (
    <Link
      href={`/exchange/${listing.id}`}
      className="group rounded-6 border-x-line bg-x-card flex h-full flex-col overflow-hidden border outline-none hover:shadow-[0_2px_10px_rgb(45_72_115/0.12)] focus-visible:outline-2 focus-visible:outline-(--color-focus)"
    >
      <div className="relative">
        {/* Listings have no photo yet; the cause-area banner stands in. */}
        <CauseBanner causeArea={listing.causeArea} className="h-120" />
        <span className="bg-x-card rounded-3 absolute top-8 left-8">
          <StatusBadge status={listing.status} />
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-6 p-12">
        <h3 className="text-x-navy text-lg leading-20 font-semibold group-hover:underline">
          {listing.title}
        </h3>
        <p className="text-gray-2">
          {listing.contact && <>{listing.contact.clientOrgName} | </>}
          {listing.sourcingChapter.name}
        </p>
        <div className="flex flex-wrap gap-6 pt-2">
          <Chip>{CAUSE_AREA_LABELS[listing.causeArea]}</Chip>
        </div>
        <p className="text-gray-3 mt-auto flex flex-wrap items-center gap-x-8 pt-8 text-sm">
          <span>Posted {formatDate(listing.postedAt)}</span>
          <VerifiedDate lastVerifiedAt={listing.lastVerifiedAt} />
        </p>
      </div>
    </Link>
  );
}
