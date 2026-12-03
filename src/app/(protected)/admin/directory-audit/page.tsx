import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  ExchangeHeader,
  ExchangePage,
} from "@/components/exchange/ExchangeShell";
import { requireRole } from "@/lib/auth/guards";
import { DIRECTORY_ADMIN_ROLES } from "@/lib/auth/roles";
import { adminListRecentAuditLogs } from "@/actions/directory-admin";

// "PROFILE_ADMIN_UPDATED" -> "Profile admin updated"
const readable = (value: string) => {
  const words = value.toLowerCase().replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const when = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** Recent directory moderation and role changes. National Admins only. */
export default async function DirectoryAuditPage() {
  await requireRole(DIRECTORY_ADMIN_ROLES);
  const rows = await adminListRecentAuditLogs(50);

  return (
    <ExchangePage>
      <nav aria-label="Breadcrumb">
        <ol className="text-x-ink flex items-center gap-6 text-[13px]">
          <li>
            <Link href="/admin/members" className="hover:text-x-navy">
              Member Review
            </Link>
          </li>
          <ChevronRight size={14} aria-hidden="true" />
          <li aria-current="page" className="text-x-navy font-semibold">
            Audit log
          </li>
        </ol>
      </nav>
      <ExchangeHeader
        title="Audit log"
        subtitle="The last 50 directory approvals, edits and role changes."
        className="border-x-ink/80 border-b pb-16"
      />
      <section className="border-x-line bg-x-card mt-24 overflow-x-auto rounded-[7px] border">
        {rows.length === 0 ? (
          <p className="text-x-ink px-16 py-24 text-[14px]">
            Nothing yet. Approvals, rejections and profile edits show up here.
          </p>
        ) : (
          <table className="w-full min-w-[720px] text-left">
            <thead className="bg-x-panel text-x-ink text-[12px] whitespace-nowrap">
              <tr>
                <th className="px-16 py-10 font-semibold">When</th>
                <th className="px-16 py-10 font-semibold">Who</th>
                <th className="px-16 py-10 font-semibold">What</th>
                <th className="px-16 py-10 font-semibold">Profile</th>
              </tr>
            </thead>
            <tbody className="text-x-ink text-[13px]">
              {rows.map((row) => (
                <tr key={row.id} className="border-x-line border-t">
                  <td className="px-16 py-12 whitespace-nowrap tabular-nums">
                    {when.format(row.createdAt)}
                  </td>
                  <td className="px-16 py-12">
                    {row.actor.email}
                    <span className="text-x-ink/70 block text-[12px]">
                      {readable(row.actor.role)}
                    </span>
                  </td>
                  <td className="px-16 py-12">{readable(row.action)}</td>
                  <td className="px-16 py-12">
                    {row.targetKind === "MEMBER" ||
                    row.targetKind === "ALUMNI" ? (
                      <Link
                        href={`/members/${row.targetKind === "MEMBER" ? "member" : "alumni"}/${encodeURIComponent(row.targetId)}`}
                        className="text-x-navy hover:underline"
                      >
                        Open {row.targetKind === "MEMBER" ? "member" : "alumni"}{" "}
                        profile
                      </Link>
                    ) : (
                      <span className="text-x-ink/70">
                        {readable(row.targetKind)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </ExchangePage>
  );
}
