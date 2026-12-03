import Link from "next/link";
import { FolderOpen, Plus, SearchX } from "lucide-react";
import { EmptyState } from "@/components/exchange/EmptyState";
import { ListingFilters } from "@/components/exchange/ListingFilters";
import {
  ExchangeHeader,
  ExchangePage,
  ExchangeTabs,
  XHeading,
} from "@/components/exchange/ExchangeShell";
import { CHAPTER_LEADERSHIP_ROLES, hasRole } from "@/lib/auth/roles";
import { getViewer } from "@/lib/graphql/handler";
import {
  hasListingQuery,
  parseListingSearchParams,
} from "@/lib/sourced-projects/listing-search";
import { listingsApi } from "@/lib/sourced-projects/listings-server";
import { canPostListing } from "@/lib/sourced-projects/permissions";
import { ListingGrid } from "./ListingGrid";

export default async function ExploreProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = parseListingSearchParams(await searchParams);
  const [firstPage, chapters, viewer] = await Promise.all([
    listingsApi.listings(query),
    listingsApi.chapters(),
    getViewer(),
  ]);
  const filtered = hasListingQuery(query);
  const canPost = viewer !== null && canPostListing(viewer);
  const isLead =
    viewer !== null && hasRole(viewer.role, CHAPTER_LEADERSHIP_ROLES);

  const empty = filtered ? (
    <EmptyState
      icon={SearchX}
      title="No projects match"
      action={
        <Link href="/exchange" className="btn btn-x btn-x-outline h-41 px-16">
          Clear search and filters
        </Link>
      }
    >
      Try a different search, or widen the status, cause area, or chapter
      filters.
    </EmptyState>
  ) : (
    <EmptyState
      icon={FolderOpen}
      title="No open projects right now"
      action={
        canPost ? (
          <Link href="/exchange/new" className="btn btn-brand h-41 px-16">
            Post a project
          </Link>
        ) : (
          <Link
            href="/exchange?status=ALL"
            className="btn btn-x btn-x-outline h-41 px-16"
          >
            See matched and past projects
          </Link>
        )
      }
    >
      When a chapter has a vetted project it can&apos;t take on, it shows up
      here for other chapters to claim.
    </EmptyState>
  );

  return (
    <ExchangePage>
      <ExchangeTabs active="discover" showMyChapter={isLead} />
      <ExchangeHeader
        title="Explore Projects"
        subtitle="Find opportunities that fit your chapter."
        actions={
          canPost && (
            <Link href="/exchange/new" className="btn btn-brand h-41 px-12">
              <Plus size={12} strokeWidth={1.75} />
              Post a project
            </Link>
          )
        }
      />
      <div className="pt-28">
        <ListingFilters query={query} chapters={chapters} />
      </div>
      <section aria-labelledby="all-projects" className="pt-28">
        <div className="flex items-baseline justify-between pb-18">
          <XHeading id="all-projects" className="font-semibold">
            {filtered ? "Results" : "All projects"}
          </XHeading>
          <span className="text-x-ink tabular-nums" aria-live="polite">
            {firstPage.totalCount.toLocaleString()}{" "}
            {firstPage.totalCount === 1 ? "project" : "projects"}
          </span>
        </div>
        {/* A new query starts a fresh grid instead of appending to the old one. */}
        <ListingGrid
          key={JSON.stringify(query)}
          initial={firstPage}
          query={query}
          empty={empty}
        />
      </section>
    </ExchangePage>
  );
}
