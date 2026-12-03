import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ClaimActions } from "@/components/exchange/ClaimActions";
import { ClaimStatusBadge } from "@/components/exchange/StatusBadge";
import { PageHeader } from "@/components/ui/PageHeader";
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
  { direction: "INCOMING", param: "incoming", label: "For your listings" },
  {
    direction: "OUTGOING",
    param: "outgoing",
    label: "Your chapter's requests",
  },
];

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
  return (
    <li className="border-separator flex flex-col gap-12 border-b py-16 last:border-b-0 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-8">
          <Link
            href={`/exchange/${claim.listing.id}`}
            className="text-gray-1 text-lg font-medium hover:underline"
          >
            {claim.listing.title}
          </Link>
          <ClaimStatusBadge status={claim.status} />
        </div>
        <p className="text-gray-2">
          {direction === "INCOMING" ? (
            <>
              Requested by{" "}
              <strong className="text-gray-1">
                {claim.claimingChapter.name}
              </strong>
              {showSourcingChapter && (
                <> for {claim.listing.sourcingChapter.name}</>
              )}
            </>
          ) : (
            <>Posted by {claim.listing.sourcingChapter.name}</>
          )}{" "}
          on {formatDate(claim.requestedAt)}
          {claim.resolvedAt && <> · updated {formatDate(claim.resolvedAt)}</>}
        </p>
        {claim.message && (
          <blockquote className="border-separator text-gray-2 max-w-[68ch] border-l-2 pl-12 whitespace-pre-line">
            {claim.message}
          </blockquote>
        )}
      </div>
      {actions.length > 0 && (
        <div className="shrink-0">
          <ClaimActions claimId={claim.id} actions={actions} />
        </div>
      )}
    </li>
  );
}

function Group({
  title,
  empty,
  claims,
  direction,
  showSourcingChapter,
}: {
  title: string;
  empty: string;
  claims: ClaimWithListing[];
  direction: ClaimDirection;
  showSourcingChapter: boolean;
}) {
  return (
    <section className="space-y-8">
      <h2 className="text-gray-1 text-xl">
        {title}{" "}
        <span className="text-gray-3 tabular-nums">{claims.length}</span>
      </h2>
      {claims.length === 0 ? (
        <p className="text-gray-3">{empty}</p>
      ) : (
        <ul>
          {claims.map((claim) => (
            <ClaimRow
              key={claim.id}
              claim={claim}
              direction={direction}
              showSourcingChapter={showSourcingChapter}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

// The approve/reject screen: claims on the chapter's listings, and the
// chapter's own requests. Chapter leads and admins only.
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
  const [incoming, outgoing] = await Promise.all(
    tabs.map((t) => listingsApi.claims(t.direction))
  );
  const pendingCounts: Record<ClaimDirection, number> = {
    INCOMING: incoming.filter((c) => c.status === "PENDING").length,
    OUTGOING: (outgoing ?? []).filter((c) => c.status === "PENDING").length,
  };
  const claims = tab.direction === "INCOMING" ? incoming : outgoing;
  const byStatus = (statuses: string[]) =>
    claims.filter((c) => statuses.includes(c.status));
  const incomingTab = tab.direction === "INCOMING";
  const showSourcingChapter = viewer.chapterId === null;

  return (
    <div className="h-full overflow-y-auto pt-32">
      <div className="px-32">
        <Link
          href="/exchange"
          className="text-gray-2 hover:text-gray-1 inline-flex items-center gap-4"
        >
          <ArrowLeft size={12} strokeWidth={1.5} />
          Back to projects
        </Link>
      </div>
      <PageHeader
        title="Claim requests"
        subtitle={
          incomingTab
            ? "Chapters asking to take on your listings."
            : "Listings your chapter asked to take on."
        }
      />
      <nav
        aria-label="Claim requests"
        className="border-separator mx-32 flex gap-16 border-b"
      >
        {tabs.map((t) => (
          <Link
            key={t.param}
            href={`/exchange/claims?tab=${t.param}`}
            aria-current={t === tab ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 py-8",
              t === tab
                ? "text-gray-1 border-(--color-gray-1)"
                : "text-gray-3 hover:text-gray-1 border-transparent"
            )}
          >
            {t.label}
            {pendingCounts[t.direction] > 0 && (
              <span className="text-gray-3 tabular-nums">
                {" "}
                ({pendingCounts[t.direction]})
              </span>
            )}
          </Link>
        ))}
      </nav>
      <div className="max-w-[960px] space-y-32 px-32 pt-24 pb-48">
        <Group
          title={
            incomingTab ? "Waiting for your answer" : "Waiting for an answer"
          }
          empty={
            incomingTab
              ? "No requests to review."
              : "Your chapter has no open requests."
          }
          claims={byStatus(["PENDING"])}
          direction={tab.direction}
          showSourcingChapter={showSourcingChapter}
        />
        <Group
          title="Matched"
          empty="No matched projects yet."
          claims={byStatus(["APPROVED"])}
          direction={tab.direction}
          showSourcingChapter={showSourcingChapter}
        />
        <Group
          title="Past requests"
          empty="Nothing here yet."
          claims={byStatus(["REJECTED", "WITHDRAWN", "EXPIRED", "ABANDONED"])}
          direction={tab.direction}
          showSourcingChapter={showSourcingChapter}
        />
      </div>
    </div>
  );
}
