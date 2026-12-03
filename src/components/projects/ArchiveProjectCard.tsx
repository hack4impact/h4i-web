import Link from "next/link";
import type { ProjectStage } from "@prisma/client";
import { Chip } from "@/components/exchange/ExchangeShell";
import { Pill, type PillTone } from "@/components/exchange/StatusBadge";
import { DetailImage } from "@/components/projects/DetailMedia";

export const STAGE_LABELS: Record<ProjectStage, string> = {
  design: "Design",
  development: "Development",
  launched: "Launched",
  maintenance: "Maintenance",
};

const STAGE_TONES: Record<ProjectStage, PillTone> = {
  design: "orange",
  development: "blue",
  launched: "green",
  maintenance: "grey",
};

export function StagePill({ stage }: { stage: ProjectStage }) {
  return <Pill label={STAGE_LABELS[stage]} tone={STAGE_TONES[stage]} />;
}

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

const MAX_TAGS = 3;

// A past or current chapter project in the archive grid. Same materials as the
// Exchange card (7px radius, #B8C7D8 border, inset image, chips), but laid out
// as a portfolio entry: the whole card opens the project, and it lifts on
// hover instead of sliding to a description.
export function ArchiveProjectCard({
  project,
  chapterName,
  thumbnail,
  canEdit,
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
  canEdit: boolean;
}) {
  const name = project.name || "Untitled project";
  const href = `/projects/${encodeURIComponent(project.id)}`;
  const year = project.startDate
    ? new Date(project.startDate).getUTCFullYear()
    : null;
  const tags = [
    ...project.techStack.map((tag) => ({ tag, tone: "skill" as const })),
    ...project.causeAreas.map((tag) => ({ tag, tone: "category" as const })),
  ];
  return (
    <li className="group border-x-line bg-x-card relative flex min-w-0 flex-col rounded-[7px] border p-11 transition-[box-shadow,border-color] duration-200 focus-within:border-(--color-x-blue) hover:border-(--color-x-blue) hover:shadow-[0_6px_18px_rgba(35,74,118,0.12)]">
      <div className="border-x-image-line relative h-140 overflow-hidden rounded-[4px] border">
        {thumbnail ? (
          <DetailImage
            src={thumbnail}
            alt=""
            className="bg-x-sky h-full w-full object-cover"
            fallback=""
          />
        ) : (
          <ProjectMonogram name={name} />
        )}
        <span className="absolute top-8 left-8">
          <StagePill stage={project.stage} />
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col px-2 pt-12">
        <h3 className="text-x-navy text-[18px] leading-[22px] font-[700] break-words">
          <Link
            href={href}
            className="outline-none after:absolute after:inset-0 after:rounded-[7px] focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-(--color-focus)"
          >
            {name}
          </Link>
        </h3>
        <p className="text-x-ink mt-6 text-[12px] leading-[15px]">
          {[chapterName, year ?? "Year not set"].filter(Boolean).join(" · ")}
        </p>
        <p className="text-x-ink/75 mt-2 text-[12px] leading-[15px]">
          {project.nonprofitPartnerName || "Partner not listed"}
        </p>
        <div className="mt-auto flex items-end justify-between gap-8 pt-14">
          <div className="flex min-w-0 flex-wrap gap-6">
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
          {canEdit && (
            <Link
              href={`${href}/edit`}
              className="btn btn-x btn-x-outline relative z-10 h-28 shrink-0 px-10 text-[13px]"
            >
              Edit
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}
