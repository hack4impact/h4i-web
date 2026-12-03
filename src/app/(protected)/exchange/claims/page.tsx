import Link from "next/link";
import { notFound } from "next/navigation";
import { ClaimActions } from "@/components/exchange/ClaimActions";
import { ClaimStatusBadge } from "@/components/exchange/StatusBadge";
import {
  ExchangeHeader,
  ExchangePage,
  ExchangeTabs,
} from "@/components/exchange/ExchangeShell";
import { CHAPTER_LEADERSHIP_ROLES, hasRole } from "@/lib/auth/roles";
import { getViewer } from "@/lib/graphql/handler";
import { formatDate } from "@/lib/sourced-projects/labels";
import type {
  ClaimAction,
  ClaimDirection,
  ClaimWithListing,
} from "@/lib/sourced-projects/listings-api";
import { listingsApi } from "@/lib/sourced-projects/listings-server";
import { cn } from "@/lib/utils";

const TABS: { direction: ClaimDirection; param: string; label: string }[] = [
  { direction: "INCOMING", param: "incoming", label: "Incoming requests" },
  { direction: "OUTGOING", param: "outgoing", label: "Outgoing requests" },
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
          className="text-x-navy text-lg font-semibold hover:underline"
        >
          {claim.listing.title}
        </Link>
        {showSourcingChapter && (
          <p className="text-gray-3 mt-2">
            For {claim.listing.sourcingChapter.name}
          </p>
        )}
        {claim.message && (
          <blockquote className="border-x-line text-gray-2 mt-6 max-w-[60ch] border-l-2 pl-10 whitespace-pre-line">
            {claim.message}
          </blockquote>
        )}
      </td>
      <td className="text-gray-1 px-16 py-14">
        <span className="sr-only">
          {direction === "INCOMING" ? "Requested by " : "Posted by "}
        </span>
        {otherChapter}
      </td>
      <td className="text-gray-2 px-16 py-14 whitespace-nowrap tabular-nums">
        {formatDate(claim.requestedAt)}
        {claim.resolvedAt && (
          <span className="text-gray-3 block text-sm">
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
          <Link href={`/exchange/${claim.listing.id}`} className="btn">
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
  const [incoming, outgoing, chapters] = await Promise.all([
    listingsApi.claims("INCOMING"),
    viewer.chapterId ? listingsApi.claims("OUTGOING") : Promise.resolve([]),
    listingsApi.chapters(),
  ]);
  const pendingCounts: Record<ClaimDirection, number> = {
    INCOMING: incoming.filter((c) => c.status === "PENDING").length,
    OUTGOING: outgoing.filter((c) => c.status === "PENDING").length,
  };
  const incomingTab = tab.direction === "INCOMING";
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
        className="border-x-line mt-20 flex gap-20 border-b"
      >
        {tabs.map((t) => (
          <Link
            key={t.param}
            href={`/exchange/claims?tab=${t.param}`}
            aria-current={t === tab ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 py-8 text-lg",
              t === tab
                ? "text-x-navy border-(--color-x-blue)"
                : "text-gray-3 hover:text-x-navy border-transparent"
            )}
          >
            {t.label}
            {pendingCounts[t.direction] > 0 && (
              <span className="tabular-nums">
                {" "}
                ({pendingCounts[t.direction]})
              </span>
            )}
          </Link>
        ))}
      </nav>

      <section className="rounded-6 border-x-line bg-x-card mt-20 overflow-x-auto border">
        <h2 className="text-x-navy px-16 pt-16 text-xl font-semibold">
          {tab.label}
        </h2>
        <p className="text-gray-2 px-16 pt-2 pb-12">
          {incomingTab
            ? "Chapters interested in your published projects. Approve or reject each request."
            : "Projects your chapter asked to take on."}
        </p>
        {claims.length === 0 ? (
          <p className="text-gray-3 border-x-line border-t px-16 py-24">
            {incomingTab
              ? "No requests yet. You'll get an email when a chapter asks for one of your projects."
              : "Your chapter hasn't requested any projects yet."}
          </p>
        ) : (
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-x-canvas text-gray-3">
              <tr>
                <th className="px-16 py-8 font-normal">Project</th>
                <th className="px-16 py-8 font-normal">
                  {incomingTab ? "Requested by" : "Posted by"}
                </th>
                <th className="px-16 py-8 font-normal">Date requested</th>
                <th className="px-16 py-8 font-normal">Status</th>
                <th className="px-16 py-8 font-normal">Action</th>
              </tr>
            </thead>
            <tbody>
              {claims.map((claim) => (
                <ClaimRow
                  key={claim.id}
                  claim={claim}
                  direction={tab.direction}
                  showSourcingChapter={showSourcingChapter}
                />
              ))}
            </tbody>
          </table>
        )}
      </section>
    </ExchangePage>
  );
}
