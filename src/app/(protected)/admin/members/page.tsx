import Link from "next/link";
import {
  ExchangeHeader,
  ExchangePage,
} from "@/components/exchange/ExchangeShell";
import { Pill, type PillTone } from "@/components/exchange/StatusBadge";
import { PersonAvatar } from "@/components/directory/PersonAvatar";
import { ReviewActions } from "@/components/directory/ReviewActions";
import {
  adminCountProfilesByStatus,
  adminListProfilesForReview,
} from "@/actions/directory-admin";
import { requireRole } from "@/lib/auth/guards";
import { DIRECTORY_ADMIN_ROLES } from "@/lib/auth/roles";
import {
  APPROVAL_LABELS,
  KIND_LABELS,
  positionLabel,
} from "@/lib/directory/labels";
import { formatDate } from "@/lib/sourced-projects/labels";
import { cn } from "@/lib/utils";

const TABS = [
  { status: "PENDING", label: "Pending" },
  { status: "APPROVED", label: "Approved" },
  { status: "REJECTED", label: "Rejected" },
  { status: "ALL", label: "All" },
] as const;

const TONES: Record<keyof typeof APPROVAL_LABELS, PillTone> = {
  PENDING: "orange",
  APPROVED: "green",
  REJECTED: "grey",
};

// Profile review for National Admins, after the FA25 "User Management" table:
// status tabs, one row per profile, approve / reject inline. FA25's Subteam
// column is Chapter here (the data model has chapters, not subteams), and the
// card view was dropped with the member directory's.
export default async function MemberReviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRole(DIRECTORY_ADMIN_ROLES);
  const { status: raw } = await searchParams;
  const tab = TABS.find((t) => t.status === raw) ?? TABS[0];
  const [profiles, counts] = await Promise.all([
    adminListProfilesForReview(tab.status),
    adminCountProfilesByStatus(),
  ]);
  const total = counts.PENDING + counts.APPROVED + counts.REJECTED;

  return (
    <ExchangePage>
      <ExchangeHeader
        title="Member review"
        subtitle="Approve new directory profiles and keep an eye on everyone's status."
        className="border-x-ink/80 border-b pb-16"
        actions={
          <Link
            href="/admin/directory-audit"
            className="btn btn-x btn-x-outline h-41 px-14"
          >
            Audit log
          </Link>
        }
      />

      <nav
        aria-label="Profile status"
        className="border-x-line mt-24 flex flex-wrap gap-20 border-b"
      >
        {TABS.map((t) => {
          const count = t.status === "ALL" ? total : counts[t.status];
          return (
            <Link
              key={t.status}
              href={`/admin/members?status=${t.status}`}
              aria-current={t === tab ? "page" : undefined}
              className={cn(
                "-mb-px border-b-2 py-8 text-[14px]",
                t === tab
                  ? "text-x-navy border-(--color-x-navy) font-semibold"
                  : "text-x-ink hover:text-x-navy border-transparent"
              )}
            >
              {t.label}{" "}
              <span className="text-x-ink/60 tabular-nums">({count})</span>
            </Link>
          );
        })}
      </nav>

      <section className="border-x-line bg-x-card mt-20 overflow-x-auto rounded-[7px] border">
        {profiles.length === 0 ? (
          <p className="text-x-ink px-16 py-24 text-[14px]">
            {tab.status === "PENDING"
              ? "Nothing to review. New profiles show up here until you approve or reject them."
              : "No profiles here."}
          </p>
        ) : (
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-x-panel text-x-ink text-[12px] whitespace-nowrap">
              <tr>
                <th className="px-16 py-10 font-semibold">Name</th>
                <th className="px-16 py-10 font-semibold">Chapter</th>
                <th className="px-16 py-10 font-semibold">Role</th>
                <th className="px-16 py-10 font-semibold">Class of</th>
                <th className="px-16 py-10 font-semibold">Added</th>
                <th className="px-16 py-10 font-semibold">Status</th>
                <th className="px-16 py-10 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="text-x-ink text-[13px]">
              {profiles.map((p) => {
                const name = p.displayName ?? "Unnamed";
                const href = `/members/${p.kind}/${encodeURIComponent(p.id)}`;
                return (
                  <tr
                    key={`${p.kind}:${p.id}`}
                    className="border-x-line border-t align-middle"
                  >
                    <td className="px-16 py-12">
                      <div className="flex items-center gap-12">
                        <PersonAvatar name={name} size="sm" />
                        <div className="min-w-0">
                          <Link
                            href={href}
                            className="text-x-navy text-[14px] font-semibold hover:underline"
                          >
                            {name}
                          </Link>
                          <p className="text-x-ink/70 text-[12px]">
                            {[
                              KIND_LABELS[p.kind],
                              p.contactEmail,
                              p.claimed ? null : "Unclaimed",
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-16 py-12">{p.chapter?.name ?? "—"}</td>
                    <td className="px-16 py-12">
                      {positionLabel(p.position) ?? "—"}
                    </td>
                    <td className="px-16 py-12 tabular-nums">
                      {p.graduationYear ?? "—"}
                    </td>
                    <td className="px-16 py-12 whitespace-nowrap tabular-nums">
                      {formatDate(p.createdAt.toISOString())}
                    </td>
                    <td className="px-16 py-12">
                      <div className="flex flex-wrap gap-4">
                        <Pill
                          label={APPROVAL_LABELS[p.approvalStatus]}
                          tone={TONES[p.approvalStatus]}
                        />
                        {p.approvalStatus === "APPROVED" &&
                          (!p.directoryOptIn || p.adminHidden) && (
                            <Pill
                              label={p.adminHidden ? "Hidden" : "Not opted in"}
                              tone="grey"
                            />
                          )}
                      </div>
                    </td>
                    <td className="px-16 py-12">
                      <div className="flex flex-wrap items-center gap-6">
                        <ReviewActions
                          kind={p.kind === "member" ? "MEMBER" : "ALUMNI"}
                          id={p.id}
                          name={name}
                          status={p.approvalStatus}
                          compact
                        />
                        <Link
                          href={`${href}/edit`}
                          className="btn btn-x btn-x-outline h-28 px-10 text-[13px]"
                        >
                          Edit
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </ExchangePage>
  );
}
