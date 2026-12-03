import Link from "next/link";
import type { ProjectStage } from "@prisma/client";
import { Chip } from "@/components/exchange/ExchangeShell";
import { DetailImage } from "@/components/projects/DetailMedia";

export const STAGE_LABELS: Record<ProjectStage, string> = {
  design: "Design",
  development: "Development",
  launched: "Launched",
  maintenance: "Maintenance",
};

// Shown when a project has no photo: its initials on the sky-blue panel, in
// the display serif.
export function ProjectMonogram({ name }: { name: string }) {
  const initials = name
    .replace(/\[[^\]]*\]/g, "")
    .split(/\s+/)
    .filter((word) => /^[A-Za-z0-9]/.test(word))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
  return (
    <span
      aria-hidden="true"
      className="bg-x-sky font-display text-x-navy/70 flex h-full w-full items-center justify-center text-[40px] font-[700] italic"
    >
      {initials || "H4I"}
    </span>
  );
}

// The stage as the SP26 design shows it: a coloured dot and the label, in a
// small pill beside the title.
const STAGE_DOTS: Record<ProjectStage, string> = {
  design: "bg-(--color-x-blue)",
  development: "bg-(--color-x-orange-fg)",
  launched: "bg-(--color-x-cat-fg)",
  maintenance: "bg-(--color-x-green-fg)",
};

export function StageDot({ stage }: { stage: ProjectStage }) {
  return (
    <span className="bg-x-card text-x-ink inline-flex h-23 shrink-0 items-center gap-6 rounded-[7px] px-8 text-[12px]">
      <span
        aria-hidden="true"
        className={`h-7 w-7 rounded-full ${STAGE_DOTS[stage]}`}
      />
      {STAGE_LABELS[stage]}
    </span>
  );
}

const MAX_TAGS = 4;

// A project in the archive grid, laid out like the SP26 "Project Directory"
// design (large image on top, a pale panel with the title, stage, one meta
// line and tags) in the Exchange's fonts, colours and radii. The whole card
// opens the project.
export function ArchiveProjectCard({
  project,
  chapterName,
  thumbnail,
}: {
  project: {
    id: string;
    name: string;
    stage: ProjectStage;
    startDate: Date | string | null;
    nonprofitPartnerName: string | null;
    techStack: string[];
    causeAreas: string[];
  };
  chapterName?: string;
  thumbnail: string | null;
}) {
  const name = project.name || "Untitled project";
  const href = `/projects/${encodeURIComponent(project.id)}`;
  const year = project.startDate
    ? new Date(project.startDate).getUTCFullYear()
    : null;
  const meta = [chapterName, year, project.nonprofitPartnerName].filter(
    Boolean
  );
  const tags = [
    ...project.techStack.map((tag) => ({ tag, tone: "skill" as const })),
    ...project.causeAreas.map((tag) => ({ tag, tone: "category" as const })),
  ];
  return (
    <li className="group border-x-line bg-x-card relative flex min-w-0 flex-col overflow-hidden rounded-[7px] border transition-[box-shadow,border-color] duration-200 focus-within:border-(--color-x-blue) hover:border-(--color-x-blue) hover:shadow-[0_6px_18px_rgba(35,74,118,0.12)]">
      <div className="bg-x-sky relative h-200 overflow-hidden">
        {thumbnail ? (
          <DetailImage
            src={thumbnail}
            alt=""
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] motion-reduce:transition-none"
            fallback=""
          />
        ) : (
          <ProjectMonogram name={name} />
        )}
      </div>
      <div className="bg-x-panel border-x-line flex min-w-0 flex-1 flex-col border-t px-16 pt-14 pb-16">
        <div className="flex items-start justify-between gap-12">
          <h3 className="text-x-navy min-w-0 text-[19px] leading-[24px] font-[700] break-words">
            <Link
              href={href}
              className="outline-none after:absolute after:inset-0 after:rounded-[7px] focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-(--color-focus)"
            >
              {name}
            </Link>
          </h3>
          <StageDot stage={project.stage} />
        </div>
        <p className="text-x-ink mt-6 text-[12px] leading-[16px]">
          {meta.length ? meta.join(" · ") : "Year not set"}
        </p>
        <div className="mt-12 flex min-w-0 flex-wrap gap-6">
          {tags.slice(0, MAX_TAGS).map(({ tag, tone }, index) => (
            <Chip key={`${tag}-${index}`} tone={tone}>
              {tag}
            </Chip>
          ))}
          {tags.length > MAX_TAGS && (
            <span className="text-x-ink/70 self-center text-[12px]">
              +{tags.length - MAX_TAGS}
            </span>
          )}
        </div>
      </div>
    </li>
  );
}
