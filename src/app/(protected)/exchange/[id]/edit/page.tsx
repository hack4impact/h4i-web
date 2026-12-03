import { notFound } from "next/navigation";
import { ListingForm } from "@/components/exchange/ListingForm";
import {
  Breadcrumbs,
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
    <ExchangePage className="max-w-[1100px] pb-0">
      <div className="flex flex-wrap items-center justify-between gap-12">
        <Breadcrumbs
          items={[
            { label: "Project Exchange", href: "/exchange" },
            { label: listing.title, href: `/exchange/${listing.id}` },
            { label: "Edit" },
          ]}
        />
        <ExchangeTabs active={null} showMyChapter />
      </div>
      <ExchangeHeader
        title="Edit Project Details"
        subtitle="Saving also marks the listing as verified today."
      />
      <div className="pt-36">
        <ListingForm listing={listing} />
      </div>
    </ExchangePage>
  );
}
