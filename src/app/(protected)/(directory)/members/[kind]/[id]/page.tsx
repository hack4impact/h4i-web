import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import {
  Chip,
  ExchangePage,
  XCard,
  XHeading,
} from "@/components/exchange/ExchangeShell";
import { Pill, type PillTone } from "@/components/exchange/StatusBadge";
import { ContactLinks } from "@/components/directory/ContactLinks";
import { PersonAvatar } from "@/components/directory/PersonAvatar";
import { OptInToggle } from "@/components/directory/OptInToggle";
import { ReviewActions } from "@/components/directory/ReviewActions";
import {
  APPROVAL_LABELS,
  KIND_LABELS,
  positionLabel,
} from "@/lib/directory/labels";
import {
  loadProfilePage,
  parseProfileKind,
} from "@/lib/directory/profile-page";

const APPROVAL_TONES: Record<keyof typeof APPROVAL_LABELS, PillTone> = {
  PENDING: "orange",
  APPROVED: "green",
  REJECTED: "grey",
};

type Job = {
  id: string;
  company: string | null;
  title: string | null;
  location: string | null;
  startYear: number | null;
  endYear: number | null;
  isCurrent: boolean;
};
type Involvement = {
  id: string;
  roleLabel: string | null;
  position: string | null;
  projectName: string | null;
  startYear: number | null;
  endYear: number | null;
  chapter: { name: string } | null;
};

const years = (start: number | null, end: number | null, current = false) =>
  start ? `${start} – ${current || !end ? "Present" : end}` : null;

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind: rawKind, id } = await params;
  const kind = parseProfileKind(rawKind);
  if (!kind) notFound();
  const page = await loadProfilePage(kind, id);
  if (!page) notFound();
  const { profile, canEdit, isAdmin, isOwner } = page;
  const name = profile.displayName ?? "Unnamed";
  const moderation =
    "approvalStatus" in profile
      ? (profile as unknown as {
          approvalStatus: keyof typeof APPROVAL_LABELS;
          directoryOptIn: boolean;
          adminHidden: boolean;
        })
      : null;
  const jobs = ("jobExperiences" in profile ? profile.jobExperiences : []) as
    Job[] | [];
  const involvements = (
    "hackInvolvements" in profile ? profile.hackInvolvements : []
  ) as Involvement[];
  const role = positionLabel(profile.position);
  const subtitle = [
    role,
    profile.chapter?.name,
    profile.graduationYear ? `Class of ${profile.graduationYear}` : null,
  ].filter(Boolean);

  return (
    <ExchangePage className="max-w-[1180px] md:px-41">
      <div className="flex flex-wrap items-center justify-between gap-12">
        <nav aria-label="Breadcrumb">
          <ol className="text-x-ink flex flex-wrap items-center gap-6 text-[13px]">
            <li>
              <Link href="/members" className="hover:text-x-navy">
                Member Directory
              </Link>
            </li>
            <ChevronRight size={14} aria-hidden="true" />
            <li aria-current="page" className="text-x-navy font-semibold">
              {name}
            </li>
          </ol>
        </nav>
        {canEdit && (
          <Link
            href={`/members/${kind}/${encodeURIComponent(profile.id)}/edit`}
            className="btn btn-brand h-41 px-16"
          >
            {isOwner ? "Edit my profile" : "Edit profile"}
          </Link>
        )}
      </div>

      <header className="mt-24 flex flex-wrap items-center gap-24">
        <PersonAvatar name={name} size="lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-8">
            <Pill
              label={KIND_LABELS[kind]}
              tone={kind === "alumni" ? "grey" : "blue"}
            />
            {moderation && moderation.approvalStatus !== "APPROVED" && (
              <Pill
                label={APPROVAL_LABELS[moderation.approvalStatus]}
                tone={APPROVAL_TONES[moderation.approvalStatus]}
              />
            )}
          </div>
          <h1 className="font-display text-x-navy mt-8 text-[40px] leading-[1.1] font-[700] break-words italic md:text-[48px]">
            {name}
          </h1>
          {subtitle.length > 0 && (
            <p className="text-x-ink mt-8 text-[15px]">
              {subtitle.join(" · ")}
            </p>
          )}
          <div className="mt-14">
            <ContactLinks profile={profile} />
          </div>
        </div>
      </header>

      <div className="mt-32 grid grid-cols-1 items-start gap-28 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-32">
          <section className="space-y-12">
            <XHeading>About</XHeading>
            <p className="text-x-ink max-w-[75ch] text-[14px] leading-[20px] whitespace-pre-wrap">
              {profile.bio ?? `${name} hasn't added a bio yet.`}
            </p>
          </section>
          {profile.skills.length > 0 && (
            <section className="space-y-12">
              <XHeading>Skills</XHeading>
              <div className="flex flex-wrap gap-6">
                {profile.skills.map((skill) => (
                  <Chip key={skill} tone="skill">
                    {skill}
                  </Chip>
                ))}
              </div>
            </section>
          )}
          {profile.interests.length > 0 && (
            <section className="space-y-12">
              <XHeading>Interests</XHeading>
              <div className="flex flex-wrap gap-6">
                {profile.interests.map((interest) => (
                  <Chip key={interest}>{interest}</Chip>
                ))}
              </div>
            </section>
          )}
          {jobs.length > 0 && (
            <section className="space-y-12">
              <XHeading>Experience</XHeading>
              <ul className="space-y-10">
                {jobs.map((job) => (
                  <li
                    key={job.id}
                    className="border-x-line bg-x-card rounded-[7px] border px-16 py-12"
                  >
                    <p className="text-x-navy text-[15px] font-semibold">
                      {[job.title, job.company].filter(Boolean).join(" at ")}
                    </p>
                    <p className="text-x-ink/75 mt-2 text-[13px]">
                      {[
                        years(job.startYear, job.endYear, job.isCurrent),
                        job.location,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {involvements.length > 0 && (
            <section className="space-y-12">
              <XHeading>At Hack4Impact</XHeading>
              <ul className="space-y-10">
                {involvements.map((item) => (
                  <li
                    key={item.id}
                    className="border-x-line bg-x-card rounded-[7px] border px-16 py-12"
                  >
                    <p className="text-x-navy text-[15px] font-semibold">
                      {item.roleLabel ??
                        positionLabel(item.position) ??
                        "Member"}
                      {item.projectName && ` · ${item.projectName}`}
                    </p>
                    <p className="text-x-ink/75 mt-2 text-[13px]">
                      {[item.chapter?.name, years(item.startYear, item.endYear)]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="min-w-0 space-y-20">
          <div className="border-x-ink/70 bg-x-panel rounded-[7px] border-[0.5px] p-21">
            <dl className="space-y-14">
              <Fact label="Chapter">{profile.chapter?.name ?? "—"}</Fact>
              <Fact label="Role">{role ?? "—"}</Fact>
              <Fact label="Major">{profile.major ?? "—"}</Fact>
              <Fact label="Graduation year">
                {profile.graduationYear ?? "—"}
              </Fact>
              <Fact label="Location">{profile.location ?? "—"}</Fact>
            </dl>
          </div>
          {moderation && (isAdmin || isOwner) && (
            <XCard as="section" className="space-y-12">
              <h2 className="text-x-navy text-[16px] font-[700]">
                {isAdmin ? "Review" : "Visibility"}
              </h2>
              <dl className="space-y-10 text-[13px]">
                <div className="flex justify-between gap-12">
                  <dt>Status</dt>
                  <dd>
                    <Pill
                      label={APPROVAL_LABELS[moderation.approvalStatus]}
                      tone={APPROVAL_TONES[moderation.approvalStatus]}
                    />
                  </dd>
                </div>
                <div className="flex justify-between gap-12">
                  <dt>Shown in directory</dt>
                  <dd className="font-semibold">
                    {moderation.approvalStatus === "APPROVED" &&
                    moderation.directoryOptIn &&
                    !moderation.adminHidden
                      ? "Yes"
                      : "No"}
                  </dd>
                </div>
              </dl>
              {isOwner && (
                <>
                  <p className="text-x-ink/75 text-[12px]">
                    {moderation.approvalStatus === "PENDING"
                      ? "A National Admin reviews new profiles. Choose now whether to appear once it's approved."
                      : "Only signed-in Hack4Impact members can see the directory."}
                  </p>
                  <OptInToggle
                    kind={kind === "member" ? "MEMBER" : "ALUMNI"}
                    id={profile.id}
                    optedIn={moderation.directoryOptIn}
                  />
                </>
              )}
              {isAdmin && moderation.approvalStatus !== "APPROVED" && (
                <ReviewActions
                  kind={kind === "member" ? "MEMBER" : "ALUMNI"}
                  id={profile.id}
                  name={name}
                  status={moderation.approvalStatus}
                />
              )}
            </XCard>
          )}
        </aside>
      </div>
    </ExchangePage>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-x-ink/75 text-[11px] font-semibold tracking-[0.06em] uppercase">
        {label}
      </dt>
      <dd className="text-x-navy mt-2 text-[14px] font-semibold break-words">
        {children}
      </dd>
    </div>
  );
}
