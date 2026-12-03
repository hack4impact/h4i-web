import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, ExternalLink, FileText } from "lucide-react";
import { CoverImage } from "@/components/exchange/CoverImage";
import { ClaimPanel } from "@/components/exchange/ClaimPanel";
import { ContactPanel } from "@/components/exchange/ContactPanel";
import { ListingManageActions } from "@/components/exchange/ListingManageActions";
import { StatusBadge } from "@/components/exchange/StatusBadge";
import { VerifiedDate } from "@/components/exchange/VerifiedDate";
import {
  ExchangePage,
  ExchangeTabs,
  XHeading,
} from "@/components/exchange/ExchangeShell";
import { CHAPTER_LEADERSHIP_ROLES, hasRole } from "@/lib/auth/roles";
import { getViewer } from "@/lib/graphql/handler";
import {
  CAUSE_AREA_LABELS,
  formatDate,
  LINK_TYPE_LABELS,
} from "@/lib/sourced-projects/labels";
import { listingsApi } from "@/lib/sourced-projects/listings-server";
import { canManageListing } from "@/lib/sourced-projects/permissions";
import { isStale, STALE_AFTER_DAYS } from "@/lib/sourced-projects/verification";
import { claimPanelMode } from "@/lib/sourced-projects/claim-view";
import { MAX_CLAIM_MESSAGE_LENGTH } from "@/lib/sourced-projects/claims";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-10">
      <XHeading>{title}</XHeading>
      {children}
    </section>
  );
}

function Prose({ children }: { children: string }) {
  return (
    <p className="text-x-ink max-w-[90ch] text-[14px] leading-[19px] whitespace-pre-line">
      {children}
    </p>
  );
}

// Overview label (12px semibold) over its value (14px semibold).
function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-2">
      <dt className="text-x-ink text-[12px] leading-[17px] font-semibold">
        {label}
      </dt>
      <dd className="text-x-ink text-[14px] leading-[21px] font-semibold break-words">
        {children}
      </dd>
    </div>
  );
}

export default async function ListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [listing, viewer] = await Promise.all([
    listingsApi.listing(id),
    getViewer(),
  ]);
  if (!listing) notFound();
  const canManage =
    viewer !== null && canManageListing(viewer, listing.sourcingChapter.id);
  const isLead =
    viewer !== null && hasRole(viewer.role, CHAPTER_LEADERSHIP_ROLES);

  return (
    <ExchangePage className="max-w-[1237px] md:px-41">
      <div className="flex flex-wrap items-center justify-between gap-12">
        <Link
          href="/exchange"
          className="text-x-ink hover:text-x-navy inline-flex items-center gap-4 text-[13px] outline-none focus-visible:outline-2 focus-visible:outline-(--color-focus)"
        >
          <ArrowLeft size={12} strokeWidth={1.5} />
          Back to projects
        </Link>
        <ExchangeTabs active={null} showMyChapter={isLead} />
      </div>

      <header className="flex flex-wrap items-start justify-between gap-16 pt-20">
        <div className="min-w-0">
          <h1 className="font-display text-x-navy text-[48px] leading-[1.1] font-[700] italic">
            {listing.title}
          </h1>
          <p className="text-x-ink mt-6 flex flex-wrap items-center gap-x-8 text-[14px]">
            {listing.contact && (
              <>
                <span>{listing.contact.clientOrgName}</span>
                <span aria-hidden>•</span>
              </>
            )}
            <span>Posted by {listing.sourcingChapter.name}</span>
            <span aria-hidden>•</span>
            <VerifiedDate lastVerifiedAt={listing.lastVerifiedAt} />
          </p>
          <div className="mt-8">
            <StatusBadge status={listing.status} />
          </div>
          {isStale(listing.lastVerifiedAt) && (
            <p className="rounded-4 mt-12 max-w-[68ch] bg-(--badge-orange-bg) px-8 py-6 text-(--badge-orange-fg)">
              {listing.sourcingChapter.name} hasn&apos;t confirmed this listing
              in over {STALE_AFTER_DAYS} days, so some details may be out of
              date.
            </p>
          )}
        </div>
        {canManage && <ListingManageActions listingId={listing.id} />}
      </header>

      <CoverImage
        src={listing.coverImageUrl}
        causeArea={listing.causeArea}
        className="border-x-image-line mt-24 block h-240 w-full rounded-[7px] border"
      />

      <div className="grid gap-24 pt-24 lg:grid-cols-[minmax(0,1fr)_320px]">
        <article className="min-w-0 space-y-27">
          <section className="border-x-ink/70 bg-x-panel rounded-[7px] border-[0.5px] p-21">
            <XHeading>Project Overview</XHeading>
            <dl className="mt-14 grid gap-16 sm:grid-cols-2 xl:grid-cols-4">
              <Fact label="Nonprofit">
                {listing.contact ? (
                  listing.contact.clientOrgName
                ) : (
                  <span className="font-normal opacity-70">
                    Shown to chapter leads
                  </span>
                )}
              </Fact>
              <Fact label="Chapter">{listing.sourcingChapter.name}</Fact>
              <Fact label="Cause area">
                {CAUSE_AREA_LABELS[listing.causeArea]}
              </Fact>
              <Fact label="Posted">{formatDate(listing.postedAt)}</Fact>
              {listing.techContext && (
                <div className="sm:col-span-2 xl:col-span-4">
                  <Fact label="Tech context">{listing.techContext}</Fact>
                </div>
              )}
            </dl>
          </section>

          <Section title="About the project">
            <Prose>{listing.description}</Prose>
          </Section>
          <Section title="Scope and deliverables">
            <Prose>{listing.scope}</Prose>
          </Section>
          <Section title="Additional details">
            <Prose>{listing.handoffNotes}</Prose>
          </Section>
          {listing.links.length > 0 && (
            <Section title="Provided files">
              <ul className="flex flex-wrap gap-8">
                {listing.links.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noreferrer"
                      className="border-x-line bg-x-card hover:border-x-blue flex items-center gap-10 rounded-[7px] border px-12 py-10"
                    >
                      <FileText
                        size={16}
                        strokeWidth={1.5}
                        className="text-x-blue shrink-0"
                        aria-hidden
                      />
                      <span className="min-w-0">
                        <span className="text-x-ink block text-[13px] leading-[17px] font-semibold">
                          {link.label}
                        </span>
                        <span className="text-x-ink/70 block text-[11px] leading-[14px]">
                          {LINK_TYPE_LABELS[link.linkType]}
                        </span>
                      </span>
                      <ExternalLink
                        size={12}
                        strokeWidth={1.5}
                        className="text-x-ink/60"
                        aria-hidden
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </article>

        <aside className="space-y-16">
          {viewer && (
            <ClaimPanel
              listing={listing}
              mode={claimPanelMode(viewer, listing)}
              maxMessageLength={MAX_CLAIM_MESSAGE_LENGTH}
            />
          )}
          <ContactPanel contact={listing.contact} />
        </aside>
      </div>
    </ExchangePage>
  );
}
