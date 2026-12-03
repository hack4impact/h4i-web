import { DeleteProject } from "@/components/projects/DeleteProject";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/guards";
import { ProjectApiError } from "@/lib/projects/http";
import { readProject } from "@/lib/projects/service";
import { canProjectAction } from "@/lib/projects/permissions";
import { selectedMemberReferences } from "@/lib/projects/references";
import { projectUrl } from "@/lib/projects/urls";
import { MemberAvatar } from "@/components/projects/ReferencePickers";
import { DetailImage, DetailMedia } from "@/components/projects/DetailMedia";
import type { ReactNode } from "react";
import { ArrowLeft, ExternalLink, Link2 } from "lucide-react";
import {
  Chip,
  ExchangePage,
  XCard,
  XHeading,
} from "@/components/exchange/ExchangeShell";
import { Pill } from "@/components/exchange/StatusBadge";
import {
  ProjectMonogram,
  STAGE_LABELS,
  StagePill,
} from "@/components/projects/ArchiveProjectCard";
import { db } from "@/lib/db";

function date(value: Date | string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}
export default async function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { user } = await requireSession();
  const { id } = await params;
  let project;
  try {
    project = await readProject(user, id);
  } catch (error) {
    if (error instanceof ProjectApiError && error.status === 404) notFound();
    throw error;
  }
  const [chapter, members] = await Promise.all([
    db.chapter.findUnique({
      where: { id: project.chapterId },
      select: { name: true },
    }),
    selectedMemberReferences(
      user,
      project.teamMembers.map((member) => member.userId)
    ),
  ]);
  const photo = projectUrl(project.nonprofitPartnerPhoto, true);
  const media = project.demoMedia
    .map((url) => projectUrl(url, true))
    .filter((url): url is string => Boolean(url));
  const links = project.resourceLinks
    .map((link) => ({ ...link, href: projectUrl(link.url) }))
    .filter((link) => link.href);
  const chapterName = chapter?.name || "Chapter";
  const year = project.startDate
    ? new Date(project.startDate).getUTCFullYear()
    : null;
  const canEdit = canProjectAction(user, "edit", project.chapterId);
  const canDelete = canProjectAction(user, "delete", project.chapterId);
  return (
    <ExchangePage className="max-w-[1237px] md:px-41">
      <Link
        href="/projects"
        className="text-x-ink hover:text-x-navy inline-flex items-center gap-6 text-[13px]"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        Back to projects
      </Link>

      <header className="mt-16 flex flex-wrap items-start justify-between gap-16">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-6">
            <StagePill stage={project.stage} />
            {project.isDraft && (
              <Pill label="Unpublished draft" tone="orange" />
            )}
          </div>
          <h1 className="font-display text-x-navy mt-12 text-[40px] leading-[1.1] font-[700] break-words italic md:text-[48px]">
            {project.name || "Untitled project"}
          </h1>
          {project.tagline && (
            <p className="text-x-ink mt-10 max-w-[70ch] text-[16px] leading-[22px]">
              {project.tagline}
            </p>
          )}
          <p className="text-x-ink/75 mt-8 text-[13px]">
            {[chapterName, year].filter(Boolean).join(" · ")}
          </p>
        </div>
        {(canEdit || canDelete) && (
          <div className="flex flex-wrap gap-8">
            {canDelete && <DeleteProject id={id} name={project.name} />}
            {canEdit && (
              <Link
                href={`/projects/${encodeURIComponent(id)}/edit`}
                className="btn btn-brand h-41 px-16"
              >
                Edit
              </Link>
            )}
          </div>
        )}
      </header>

      <div className="mt-28 grid min-w-0 grid-cols-1 items-start gap-28 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-32">
          <section
            aria-label="Project overview"
            className="border-x-ink/70 bg-x-panel rounded-[7px] border-[0.5px] p-21"
          >
            <XHeading>Project Overview</XHeading>
            <dl className="mt-16 grid grid-cols-2 gap-x-24 gap-y-14 sm:grid-cols-4">
              <Fact label="Chapter">{chapterName}</Fact>
              <Fact label="Stage">{STAGE_LABELS[project.stage]}</Fact>
              <Fact label="Started">
                {project.startDate ? date(project.startDate) : "Not set"}
              </Fact>
              <Fact label="Ended">
                {project.endDate ? date(project.endDate) : "Ongoing"}
              </Fact>
            </dl>
            {(project.techStack.length > 0 ||
              project.causeAreas.length > 0) && (
              <div className="mt-18 flex flex-wrap gap-6">
                {project.techStack.map((tag) => (
                  <Chip key={`tech-${tag}`} tone="skill">
                    {tag}
                  </Chip>
                ))}
                {project.causeAreas.map((tag) => (
                  <Chip key={`cause-${tag}`}>{tag}</Chip>
                ))}
              </div>
            )}
          </section>

          {(project.problemStatement || project.goalStatement) && (
            <section className="space-y-14">
              <XHeading>Project Goal</XHeading>
              {project.problemStatement && (
                <div>
                  <h3 className="text-x-navy mb-4 text-[14px] font-semibold">
                    What problem were we solving?
                  </h3>
                  <Prose>{project.problemStatement}</Prose>
                </div>
              )}
              {project.goalStatement && (
                <div>
                  <h3 className="text-x-navy mb-4 text-[14px] font-semibold">
                    What was our goal?
                  </h3>
                  <Prose>{project.goalStatement}</Prose>
                </div>
              )}
            </section>
          )}

          {project.solutionDescription && (
            <section className="space-y-14">
              <XHeading>Solution</XHeading>
              <Prose>{project.solutionDescription}</Prose>
            </section>
          )}

          {media.length > 0 && (
            <section className="space-y-14">
              <XHeading>Photos &amp; Videos</XHeading>
              <div className="grid grid-cols-1 gap-16 md:grid-cols-2">
                {media.map((src, index) => (
                  <DetailMedia
                    key={`${src}-${index}`}
                    src={src}
                    index={index}
                  />
                ))}
              </div>
            </section>
          )}

          {links.length > 0 && (
            <section className="space-y-14">
              <XHeading>Resource Links</XHeading>
              <ul className="flex flex-wrap gap-10">
                {links.map((link, index) => (
                  <li key={`${link.type}-${index}`} className="min-w-0">
                    <a
                      href={link.href!}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={link.url}
                      className="border-x-line bg-x-card text-x-navy hover:border-x-ink flex max-w-full items-center gap-8 rounded-[7px] border px-12 py-8 text-[13px]"
                    >
                      <Link2
                        size={14}
                        aria-hidden="true"
                        className="shrink-0"
                      />
                      <span className="font-semibold whitespace-nowrap">
                        {link.type === "GoogleDrive"
                          ? "Google Drive"
                          : link.type}
                      </span>
                      <span className="text-x-ink/70 truncate">
                        {link.url.replace(/^https?:\/\//, "")}
                      </span>
                      <ExternalLink
                        size={12}
                        aria-hidden="true"
                        className="shrink-0"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="min-w-0 space-y-20">
          <XCard as="section" className="space-y-14">
            <h2 className="text-x-navy text-[18px] font-[700]">
              Nonprofit partner
            </h2>
            <div className="border-x-image-line flex h-140 items-center justify-center overflow-hidden rounded-[4px] border bg-white">
              {photo ? (
                <DetailImage
                  src={photo}
                  alt={`${project.nonprofitPartnerName || "Partner"} logo`}
                  className="max-h-full max-w-full object-contain p-12"
                />
              ) : (
                <ProjectMonogram
                  name={project.nonprofitPartnerName || project.name || ""}
                />
              )}
            </div>
            <div>
              <p className="text-x-navy text-[14px] font-semibold break-words">
                {project.nonprofitPartnerName || "Partner not listed"}
              </p>
              {project.nonprofitPartnerId && (
                <p className="text-x-ink/75 mt-2 text-[12px]">
                  Linked to Partner Directory
                </p>
              )}
              {project.lastUpdated && (
                <p className="text-x-ink/75 mt-8 text-[12px]">
                  Last updated {date(project.lastUpdated)}
                </p>
              )}
            </div>
          </XCard>

          {project.teamMembers.length > 0 && (
            <XCard as="section" className="space-y-14">
              <h2 className="text-x-navy text-[18px] font-[700]">Team</h2>
              <ul className="space-y-12">
                {project.teamMembers.map((member) => {
                  const person = members.find(
                    (item) => item.id === member.userId
                  );
                  return (
                    <li
                      key={`${member.userId}-${member.role}`}
                      className="flex min-w-0 items-center gap-12"
                    >
                      <MemberAvatar name={person?.name || "Member"} />
                      <div className="min-w-0 break-words">
                        <p className="text-x-ink text-[14px] font-semibold">
                          {person?.name || "Member"}
                        </p>
                        <p className="text-x-ink/75 text-[12px]">
                          {member.role}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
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
      <dt className="text-x-ink text-[12px] font-semibold">{label}</dt>
      <dd className="text-x-navy mt-2 text-[14px] font-semibold break-words">
        {children}
      </dd>
    </div>
  );
}

function Prose({ children }: { children: ReactNode }) {
  return (
    <p className="text-x-ink max-w-[75ch] text-[14px] leading-[19px] break-words whitespace-pre-wrap">
      {children}
    </p>
  );
}
