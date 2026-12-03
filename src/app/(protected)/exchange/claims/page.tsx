import Link from "next/link";
import { notFound } from "next/navigation";
import { ClaimActions } from "@/components/exchange/ClaimActions";
import {
  ClaimStatusBadge,
  StatusBadge,
} from "@/components/exchange/StatusBadge";
import {
  ExchangeHeader,
  ExchangePage,
  ExchangeTabs,
  XHeading,
} from "@/components/exchange/ExchangeShell";
import { CHAPTER_LEADERSHIP_ROLES, hasRole } from "@/lib/auth/roles";
import { getViewer } from "@/lib/graphql/handler";
import { formatDate } from "@/lib/sourced-projects/labels";
import type { SourcedProjectStatus } from "@prisma/client";
import type {
  ClaimAction,
  ClaimDirection,
  ClaimWithListing,
  ListingSummary,
} from "@/lib/sourced-projects/listings-api";
import { listingsApi } from "@/lib/sourced-projects/listings-server";
import { cn } from "@/lib/utils";

type Tab =
  | {
      kind: "requests";
      direction: ClaimDirection;
      param: string;
      label: string;
    }
  | { kind: "projects"; param: string; label: string };

const TABS: Tab[] = [
  {
    kind: "requests",
    direction: "INCOMING",
    param: "incoming",
    label: "Incoming requests",
  },
  {
    kind: "requests",
    direction: "OUTGOING",
    param: "outgoing",
    label: "Outgoing requests",
  },
  { kind: "projects", param: "projects", label: "Our projects" },
];

const ALL_STATUSES: SourcedProjectStatus[] = [
  "AVAILABLE",
  "CLAIM_PENDING",
  "CLAIMED",
  "IN_PROGRESS",
  "COMPLETED",
  "ARCHIVED",
];

// Pending first (they need an answer), then matched, then the rest; newest
// first within each.
const STATUS_ORDER: Record<string, number> = { PENDING: 0, APPROVED: 1 };
const byPriority = (a: ClaimWithListing, b: ClaimWithListing) =>
  (STATUS_ORDER[a.status] ?? 2) - (STATUS_ORDER[b.status] ?? 2) ||
  b.requestedAt.localeCompare(a.requestedAt);

// Which actions each side has on a claim, matching the rules in claims.ts.
function actionsFor(
  direction: ClaimDirection,
  claim: ClaimWithListing
): ClaimAction[] {
  if (claim.status === "PENDING") {
    return direction === "INCOMING" ? ["approve", "reject"] : ["withdraw"];
  }
  return claim.status === "APPROVED" ? ["abandon"] : [];
}

function ClaimRow({
  claim,
  direction,
  showSourcingChapter,
}: {
  claim: ClaimWithListing;
  direction: ClaimDirection;
  showSourcingChapter: boolean;
}) {
  const actions = actionsFor(direction, claim);
  const otherChapter =
    direction === "INCOMING"
      ? claim.claimingChapter.name
      : claim.listing.sourcingChapter.name;
  return (
    <tr className="border-x-line border-t align-top">
      <td className="px-16 py-14">
        <Link
          href={`/exchange/${claim.listing.id}`}
          className="text-x-navy text-[14px] font-semibold hover:underline"
        >
          {claim.listing.title}
        </Link>
        {showSourcingChapter && (
          <p className="text-x-ink mt-2 text-[12px]">
            For {claim.listing.sourcingChapter.name}
          </p>
        )}
        {claim.message && (
          <blockquote className="border-x-line text-x-ink mt-6 max-w-[60ch] border-l-2 pl-10 text-[12px] leading-[17px] whitespace-pre-line">
            {claim.message}
          </blockquote>
        )}
      </td>
      <td className="text-x-ink px-16 py-14 text-[13px]">
        <span className="sr-only">
          {direction === "INCOMING" ? "Requested by " : "Posted by "}
        </span>
        {otherChapter}
      </td>
      <td className="text-x-ink px-16 py-14 text-[13px] whitespace-nowrap tabular-nums">
        {formatDate(claim.requestedAt)}
        {claim.resolvedAt && (
          <span className="text-x-ink/70 block text-[11px]">
            updated {formatDate(claim.resolvedAt)}
          </span>
        )}
      </td>
      <td className="px-16 py-14">
        <ClaimStatusBadge status={claim.status} />
      </td>
      <td className="px-16 py-14">
        {actions.length > 0 ? (
          <ClaimActions claimId={claim.id} actions={actions} />
        ) : (
          <Link
            href={`/exchange/${claim.listing.id}`}
            className="btn btn-x btn-x-outline h-28 px-10 text-[13px]"
          >
            View
          </Link>
        )}
      </td>
    </tr>
  );
}

// "My Chapter": claims on the chapter's listings (approve or reject them here)
// and the chapter's own requests. Chapter leads and admins only.
export default async function ClaimsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const viewer = await getViewer();
  if (!viewer || !hasRole(viewer.role, CHAPTER_LEADERSHIP_ROLES)) notFound();

  // Admins have no chapter, so they only review incoming claims.
  const tabs = viewer.chapterId ? TABS : TABS.slice(0, 1);
  const { tab: tabParam } = await searchParams;
  const tab = tabs.find((t) => t.param === tabParam) ?? tabs[0];
  const [incoming, outgoing, chapters, ours] = await Promise.all([
    listingsApi.claims("INCOMING"),
    viewer.chapterId ? listingsApi.claims("OUTGOING") : Promise.resolve([]),
    listingsApi.chapters(),
    viewer.chapterId
      ? listingsApi.listings({
          first: 50,
          filter: {
            sourcingChapterId: viewer.chapterId,
            statusIn: ALL_STATUSES,
          },
        })
      : Promise.resolve(null),
  ]);
  const pendingCounts: Record<ClaimDirection, number> = {
    INCOMING: incoming.filter((c) => c.status === "PENDING").length,
    OUTGOING: outgoing.filter((c) => c.status === "PENDING").length,
  };
  const incomingTab = tab.kind === "requests" && tab.direction === "INCOMING";
  const claims = [...(incomingTab ? incoming : outgoing)].sort(byPriority);
  const showSourcingChapter = viewer.chapterId === null;
  const chapterName =
    chapters.find((c) => c.id === viewer.chapterId)?.name ?? "All chapters";

  return (
    <ExchangePage>
      <ExchangeTabs active="my-chapter" showMyChapter />
      <ExchangeHeader
        title={chapterName}
        subtitle={
          viewer.chapterId
            ? "Requests on your chapter's projects, and projects your chapter asked for."
            : "Requests on every chapter's projects."
        }
      />
      <nav
        aria-label="Requests"
        className="border-x-line mt-24 flex gap-20 border-b"
      >
        {tabs.map((t) => (
          <Link
            key={t.param}
            href={`/exchange/claims?tab=${t.param}`}
            aria-current={t === tab ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 py-8 text-[14px]",
              t === tab
                ? "text-x-navy border-(--color-x-navy) font-semibold"
                : "text-x-ink hover:text-x-navy border-transparent"
            )}
          >
            {t.label}
            {t.kind === "requests" && pendingCounts[t.direction] > 0 && (
              <span className="tabular-nums">
                {" "}
                ({pendingCounts[t.direction]})
              </span>
            )}
            {t.kind === "projects" && ours && (
              <span className="text-x-ink/60 tabular-nums">
                {" "}
                ({ours.totalCount})
              </span>
            )}
          </Link>
        ))}
      </nav>

      {tab.kind === "projects" ? (
        <OurProjects listings={ours?.nodes ?? []} />
      ) : (
        <section className="border-x-line bg-x-card mt-24 overflow-x-auto rounded-[7px] border">
          <XHeading className="px-16 pt-18">{tab.label}</XHeading>
          <p className="text-x-ink px-16 pt-4 pb-14 text-[13px]">
            {incomingTab
              ? viewer.chapterId
                ? "Chapters interested in your published projects. Approve or reject each request."
                : "Chapters interested in published projects. Approve or reject each request."
              : "Projects your chapter asked to take on."}
          </p>
          {claims.length === 0 ? (
            <p className="text-x-ink border-x-line border-t px-16 py-24 text-[13px]">
              {incomingTab
                ? "No requests yet. You'll get an email when a chapter asks for one of your projects."
                : "Your chapter hasn't requested any projects yet."}
            </p>
          ) : (
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-x-panel text-x-ink text-[12px]">
                <tr>
                  <th className="px-16 py-10 font-semibold">Project</th>
                  <th className="px-16 py-10 font-semibold">
                    {incomingTab ? "Requested by" : "Posted by"}
                  </th>
                  <th className="px-16 py-10 font-semibold">Date requested</th>
                  <th className="px-16 py-10 font-semibold">Status</th>
                  <th className="px-16 py-10 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {claims.map((claim) => (
                  <ClaimRow
                    key={claim.id}
                    claim={claim}
                    direction={incomingTab ? "INCOMING" : "OUTGOING"}
                    showSourcingChapter={showSourcingChapter}
                  />
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </ExchangePage>
  );
}

// The chapter's own Exchange listings, every status, newest first.
function OurProjects({ listings }: { listings: ListingSummary[] }) {
  return (
    <section className="border-x-line bg-x-card mt-24 overflow-x-auto rounded-[7px] border">
      <div className="flex flex-wrap items-end justify-between gap-12 px-16 pt-18 pb-14">
        <div>
          <XHeading>Our projects</XHeading>
          <p className="text-x-ink pt-4 text-[13px]">
            Projects your chapter posted to the Exchange, and where each one
            stands.
          </p>
        </div>
        <Link href="/exchange/new" className="btn btn-brand h-36 px-14">
          + Post a project
        </Link>
      </div>
      {listings.length === 0 ? (
        <p className="text-x-ink border-x-line border-t px-16 py-24 text-[13px]">
          Your chapter hasn&apos;t posted a project yet.
        </p>
      ) : (
        <table className="w-full min-w-[720px] text-left">
          <thead className="bg-x-panel text-x-ink text-[12px] whitespace-nowrap">
            <tr>
              <th className="px-16 py-10 font-semibold">Project</th>
              <th className="px-16 py-10 font-semibold">Status</th>
              <th className="px-16 py-10 font-semibold">Posted</th>
              <th className="px-16 py-10 font-semibold">Last verified</th>
              <th className="px-16 py-10 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="text-x-ink text-[13px]">
            {listings.map((listing) => (
              <tr key={listing.id} className="border-x-line border-t">
                <td className="px-16 py-12">
                  <Link
                    href={`/exchange/${listing.id}`}
                    className="text-x-navy text-[14px] font-semibold hover:underline"
                  >
                    {listing.title}
                  </Link>
                  {listing.contact && (
                    <p className="text-x-ink/75 mt-2 text-[12px]">
                      {listing.contact.clientOrgName}
                    </p>
                  )}
                </td>
                <td className="px-16 py-12">
                  <StatusBadge status={listing.status} />
                </td>
                <td className="px-16 py-12 whitespace-nowrap tabular-nums">
                  {formatDate(listing.postedAt)}
                </td>
                <td className="px-16 py-12 whitespace-nowrap tabular-nums">
                  {formatDate(listing.lastVerifiedAt)}
                </td>
                <td className="px-16 py-12">
                  <Link
                    href={`/exchange/${listing.id}/edit`}
                    className="btn btn-x btn-x-outline h-28 px-10 text-[13px]"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
