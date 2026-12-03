import { notFound } from "next/navigation";
import { ListingForm } from "@/components/exchange/ListingForm";
import {
  Breadcrumbs,
  ExchangeHeader,
  ExchangePage,
  ExchangeTabs,
} from "@/components/exchange/ExchangeShell";
import { ADMIN_ROLES, hasRole } from "@/lib/auth/roles";
import { getViewer } from "@/lib/graphql/handler";
import { listingsApi } from "@/lib/sourced-projects/listings-server";
import { canPostListing } from "@/lib/sourced-projects/permissions";

export default async function NewListingPage() {
  const viewer = await getViewer();
  if (!viewer || !canPostListing(viewer)) notFound();

  // Leaders post for their own chapter; admins have none, so they pick one.
  const chapters = hasRole(viewer.role, ADMIN_ROLES)
    ? await listingsApi.chapters()
    : undefined;

  return (
    <ExchangePage className="max-w-[1100px] pb-0">
      <div className="flex flex-wrap items-center justify-between gap-12">
        <Breadcrumbs
          items={[
            { label: "Project Exchange", href: "/exchange" },
            { label: "New project" },
          ]}
        />
        <ExchangeTabs active={null} showMyChapter />
      </div>
      <ExchangeHeader
        title="Upload New Project"
        subtitle="Share a project your chapter sourced so another chapter can take it on."
      />
      <div className="pt-36">
        <ListingForm chapters={chapters} />
      </div>
    </ExchangePage>
  );
}
