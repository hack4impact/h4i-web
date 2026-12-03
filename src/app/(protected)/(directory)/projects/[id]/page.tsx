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
import {
  ChevronRight,
  ExternalLink,
  FolderGit2,
  FolderOpen,
  Globe,
  Hash,
  type LucideIcon,
} from "lucide-react";
import type { ProjectResourceType } from "@prisma/client";
import {
  Chip,
  ExchangePage,
  XHeading,
} from "@/components/exchange/ExchangeShell";
import { Pill } from "@/components/exchange/StatusBadge";
import {
  ProjectMonogram,
  StageDot,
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

function monthYear(value: Date | string) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

const LINK_TYPES: Record<
  ProjectResourceType,
  { label: string; icon: LucideIcon }
> = {
  Slack: { label: "Slack", icon: Hash },
  GitHub: { label: "GitHub", icon: FolderGit2 },
  GoogleDrive: { label: "Google Drive", icon: FolderOpen },
  Other: { label: "Website", icon: Globe },
};

// A short, readable name for a resource link: the Slack channel, the GitHub
// owner/repo, or the host and path.
function linkName(type: ProjectResourceType, url: string) {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/+$/, "");
    if (type === "Slack") {
      const channel = parsed.hash.replace(/^#/, "") || path.split("/").at(-1);
      return channel ? `#${channel.replace(/^#/, "")}` : parsed.host;
    }
    if (type === "GitHub" && path.split("/").length >= 3)
      return path.split("/").slice(1, 3).join("/");
    if (type === "GoogleDrive") return "Project files";
    return `${parsed.host}${path}`;
  } catch {
    return url;
  }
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
  const timeline = project.startDate
    ? `${monthYear(project.startDate)} – ${project.endDate ? monthYear(project.endDate) : "Present"}`
    : "Not set";
  const [leadMedia, ...moreMedia] = media;
  return (
    <ExchangePage className="max-w-[1237px] md:px-41">
      <div className="flex flex-wrap items-center justify-between gap-12">
        <nav aria-label="Breadcrumb">
          <ol className="text-x-ink flex flex-wrap items-center gap-6 text-[13px]">
            <li>
              <Link href="/projects" className="hover:text-x-navy">
                Project Directory
              </Link>
            </li>
            <ChevronRight size={14} aria-hidden="true" />
            <li
              aria-current="page"
              className="text-x-navy max-w-[40ch] truncate font-semibold"
            >
              {project.name || "Untitled project"}
            </li>
          </ol>
        </nav>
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
      </div>

      <div className="mt-28 grid min-w-0 grid-cols-1 items-start gap-28 lg:grid-cols-[minmax(0,1fr)_300px]">
        <header className="min-w-0">
          <div className="text-x-ink flex flex-wrap items-center gap-8 text-[13px]">
            <StageDot stage={project.stage} />
            <span aria-hidden="true">·</span>
            <span>{chapterName}</span>
            {year && (
              <>
                <span aria-hidden="true">·</span>
                <span>{year}</span>
              </>
            )}
            {project.isDraft && (
              <Pill label="Unpublished draft" tone="orange" />
            )}
          </div>
          <h1 className="font-display text-x-navy mt-12 text-[40px] leading-[1.1] font-[700] break-words italic md:text-[48px]">
            {project.name || "Untitled project"}
          </h1>
          {project.tagline && (
            <p className="text-x-ink mt-10 max-w-[70ch] text-[15px] leading-[21px]">
              {project.tagline}
            </p>
          )}
          {(project.techStack.length > 0 || project.causeAreas.length > 0) && (
            <div className="mt-14 flex flex-wrap gap-6">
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
        </header>
        <aside
          aria-label="Project facts"
          className="border-x-ink/70 bg-x-panel rounded-[7px] border-[0.5px] p-21"
        >
          <dl className="space-y-14">
            <Fact label="Nonprofit partner">
              {project.nonprofitPartnerName || "Not listed"}
              {project.nonprofitPartnerId && (
                <span className="text-x-ink/75 block text-[12px] font-normal">
                  In the Partner Directory
                </span>
              )}
            </Fact>
            <Fact label="Timeline">{timeline}</Fact>
            {project.lastUpdated && (
              <Fact label="Last updated">{date(project.lastUpdated)}</Fact>
            )}
          </dl>
        </aside>

        {(project.problemStatement || project.goalStatement) && (
          <section className="min-w-0 space-y-14">
            <XHeading>Project Goal</XHeading>
            {project.problemStatement && (
              <Prose>{project.problemStatement}</Prose>
            )}
            {project.goalStatement && <Prose>{project.goalStatement}</Prose>}
          </section>
        )}
        <figure className="border-x-line flex h-220 items-center justify-center overflow-hidden rounded-[7px] border bg-white lg:col-start-2">
          {photo ? (
            <DetailImage
              src={photo}
              alt={`${project.nonprofitPartnerName || "Partner"} logo`}
              className="max-h-full max-w-full object-contain p-16"
            />
          ) : (
            <ProjectMonogram
              name={project.nonprofitPartnerName || project.name || ""}
            />
          )}
        </figure>
      </div>

      {project.teamMembers.length > 0 && (
        <section className="mt-40 space-y-14">
          <XHeading>Team</XHeading>
          <ul className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-4">
            {project.teamMembers.map((member) => {
              const person = members.find((item) => item.id === member.userId);
              return (
                <li
                  key={`${member.userId}-${member.role}`}
                  className="border-x-line bg-x-panel flex min-w-0 items-center gap-12 rounded-[7px] border px-12 py-10"
                >
                  <MemberAvatar name={person?.name || "Member"} />
                  <div className="min-w-0">
                    <p className="text-x-ink truncate text-[14px] font-semibold">
                      {person?.name || "Member"}
                    </p>
                    <p className="text-x-ink/75 truncate text-[12px]">
                      {member.role}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {(project.solutionDescription || media.length > 0) && (
        <section className="mt-40 space-y-14">
          <XHeading>Solution</XHeading>
          <div className="grid grid-cols-1 items-start gap-24 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            {leadMedia && <DetailMedia src={leadMedia} index={0} />}
            {project.solutionDescription && (
              <div className={leadMedia ? "" : "lg:col-span-2"}>
                <h3 className="text-x-navy mb-8 text-[16px] font-[700]">
                  Our Project
                </h3>
                <Prose>{project.solutionDescription}</Prose>
              </div>
            )}
          </div>
          {moreMedia.length > 0 && (
            <div className="grid grid-cols-1 gap-16 sm:grid-cols-2 lg:grid-cols-3">
              {moreMedia.map((src, index) => (
                <DetailMedia
                  key={`${src}-${index}`}
                  src={src}
                  index={index + 1}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {links.length > 0 && (
        <section className="mt-40 space-y-14">
          <XHeading>Resource Links</XHeading>
          <ul className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-3">
            {links.map((link, index) => {
              const { label, icon: Icon } = LINK_TYPES[link.type];
              return (
                <li key={`${link.type}-${index}`} className="min-w-0">
                  <a
                    href={link.href!}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={link.url}
                    className="border-x-line bg-x-panel hover:border-x-ink flex min-w-0 items-center gap-12 rounded-[7px] border px-12 py-10"
                  >
                    <span className="flex h-36 w-36 shrink-0 items-center justify-center rounded-[7px] bg-(--color-x-blue) text-white">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="text-x-ink/70 block text-[11px] font-semibold tracking-[0.06em] uppercase">
                        {label}
                      </span>
                      <span className="text-x-navy block truncate text-[14px] font-semibold">
                        {linkName(link.type, link.url)}
                      </span>
                    </span>
                    <ExternalLink
                      size={16}
                      aria-hidden="true"
                      className="text-x-ink shrink-0"
                    />
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      )}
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

function Prose({ children }: { children: ReactNode }) {
  return (
    <p className="text-x-ink max-w-[75ch] text-[14px] leading-[20px] break-words whitespace-pre-wrap">
      {children}
    </p>
  );
}
