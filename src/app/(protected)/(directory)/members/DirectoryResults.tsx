import Link from "next/link";
import { Mail } from "lucide-react";
import { LinkedInMark } from "@/components/directory/ContactLinks";
import type { DirectorySearchHit } from "@/lib/directory/search";
import { Chip } from "@/components/exchange/ExchangeShell";
import { Pill } from "@/components/exchange/StatusBadge";
import { PersonAvatar } from "@/components/directory/PersonAvatar";
import { KIND_LABELS, positionLabel } from "@/lib/directory/labels";

type Props = {
  items: DirectorySearchHit[];
};

const MAX_SKILLS = 3;

export const profileHref = (item: { kind: string; id: string }) =>
  `/members/${item.kind}/${encodeURIComponent(item.id)}`;

// The directory as a table (the card view was dropped). Each name opens the
// person's profile; email and LinkedIn are one click away.
export function DirectoryResults({ items }: Props) {
  if (items.length === 0) {
    return (
      <div className="border-x-line bg-x-card text-x-ink rounded-[7px] border p-24">
        <h2 className="text-x-navy text-[18px] font-[700]">
          No one matches these filters
        </h2>
        <p className="mt-6 text-[14px]">
          Try another search, or{" "}
          <Link href="/members" className="text-x-navy underline">
            clear all filters
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Phones: one compact row per person instead of a wide table. */}
      <ul className="border-x-line bg-x-card divide-x-line divide-y rounded-[7px] border md:hidden">
        {items.map((item) => (
          <li key={`${item.kind}:${item.id}`}>
            <Link
              href={profileHref(item)}
              className="flex items-center gap-12 px-14 py-12"
            >
              <PersonAvatar name={item.displayName} />
              <span className="min-w-0 flex-1">
                <span className="text-x-navy block truncate text-[14px] font-semibold">
                  {item.displayName ?? "Unnamed"}
                </span>
                <span className="text-x-ink/75 block truncate text-[12px]">
                  {[
                    positionLabel(item.position),
                    item.chapter?.name,
                    item.graduationYear
                      ? `'${String(item.graduationYear).slice(2)}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              {item.kind === "alumni" && (
                <Pill label={KIND_LABELS.alumni} tone="grey" />
              )}
            </Link>
          </li>
        ))}
      </ul>
      <div className="border-x-line bg-x-card hidden overflow-x-auto rounded-[7px] border md:block">
        <table className="w-full min-w-[860px] border-collapse text-left">
          <thead className="bg-x-panel text-x-ink text-[12px] whitespace-nowrap">
            <tr>
              <th className="px-16 py-10 font-semibold">Name</th>
              <th className="px-16 py-10 font-semibold">Chapter</th>
              <th className="px-16 py-10 font-semibold">Role</th>
              <th className="px-16 py-10 font-semibold">Class of</th>
              <th className="px-16 py-10 font-semibold">Skills</th>
              <th className="px-16 py-10 font-semibold">
                <span className="sr-only">Contact</span>
              </th>
            </tr>
          </thead>
          <tbody className="text-x-ink text-[13px]">
            {items.map((item) => (
              <tr
                key={`${item.kind}:${item.id}`}
                className="border-x-line hover:bg-x-panel/60 border-t align-middle"
              >
                <td className="px-16 py-12">
                  <div className="flex items-center gap-12">
                    <PersonAvatar name={item.displayName} />
                    <div className="min-w-0">
                      <Link
                        href={profileHref(item)}
                        className="text-x-navy text-[14px] font-semibold hover:underline"
                      >
                        {item.displayName ?? "Unnamed"}
                      </Link>
                      <div className="mt-2 flex flex-wrap items-center gap-6 text-[12px]">
                        {item.kind === "alumni" && (
                          <Pill label={KIND_LABELS.alumni} tone="grey" />
                        )}
                        {item.major && (
                          <span className="text-x-ink/75">{item.major}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-16 py-12">{item.chapter?.name ?? "—"}</td>
                <td className="px-16 py-12">
                  {positionLabel(item.position) ?? "—"}
                </td>
                <td className="px-16 py-12 tabular-nums">
                  {item.graduationYear ?? "—"}
                </td>
                <td className="px-16 py-12">
                  {item.skills.length > 0 ? (
                    <div className="flex flex-wrap gap-6">
                      {item.skills.slice(0, MAX_SKILLS).map((skill) => (
                        <Chip key={skill} tone="skill">
                          {skill}
                        </Chip>
                      ))}
                      {item.skills.length > MAX_SKILLS && (
                        <span className="text-x-ink/70 self-center text-[12px]">
                          +{item.skills.length - MAX_SKILLS}
                        </span>
                      )}
                    </div>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-16 py-12">
                  <div className="flex justify-end gap-4">
                    {item.contactEmail && (
                      <a
                        href={`mailto:${item.contactEmail}`}
                        aria-label={`Email ${item.displayName ?? "this person"}`}
                        title={item.contactEmail}
                        className="text-x-navy hover:bg-x-sky flex h-32 w-32 items-center justify-center rounded-[7px]"
                      >
                        <Mail size={16} aria-hidden="true" />
                      </a>
                    )}
                    {item.linkedInUrl && (
                      <a
                        href={item.linkedInUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${item.displayName ?? "This person"} on LinkedIn`}
                        className="text-x-navy hover:bg-x-sky flex h-32 w-32 items-center justify-center rounded-[7px]"
                      >
                        <LinkedInMark />
                      </a>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
