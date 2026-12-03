import { notFound } from "next/navigation";
import { ListingForm } from "@/components/exchange/ListingForm";
import {
  ExchangeHeader,
  ExchangePage,
  ExchangeTabs,
} from "@/components/exchange/ExchangeShell";
import { getViewer } from "@/lib/graphql/handler";
import { listingsApi } from "@/lib/sourced-projects/listings-server";
import { canManageListing } from "@/lib/sourced-projects/permissions";

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [listing, viewer] = await Promise.all([
    listingsApi.listing(id),
    getViewer(),
  ]);
  // Same 404 for missing and not-yours, so the page doesn't reveal which.
  if (
    !listing ||
    !viewer ||
    !canManageListing(viewer, listing.sourcingChapter.id)
  ) {
    notFound();
  }

  return (
    <ExchangePage className="max-w-[860px]">
      <ExchangeTabs active={null} showMyChapter />
      <ExchangeHeader
        title="Edit Project"
        subtitle="Saving also marks the listing as verified today."
      />
      <div className="pt-20">
        <ListingForm listing={listing} />
      </div>
    </ExchangePage>
  );
}
