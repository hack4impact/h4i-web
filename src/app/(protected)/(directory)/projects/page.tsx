import { notFound } from "next/navigation";
import {
  projectListQuery,
  projectListOptions,
  projectsUrl,
} from "@/lib/projects/sort";
import { ProjectListControls } from "@/components/projects/ProjectListControls";
import { ArchiveProjectCard } from "@/components/projects/ArchiveProjectCard";
import {
  ExchangeHeader,
  ExchangePage,
  XCard,
  XHeading,
} from "@/components/exchange/ExchangeShell";
import { projectThumbnail } from "@/lib/projects/urls";
import Link from "next/link";
import { requireSession } from "@/lib/auth/guards";
import { canProjectAction } from "@/lib/projects/permissions";
import { searchProjects } from "@/lib/projects/service";
import { db } from "@/lib/db";

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { user } = await requireSession();
  const parsed = projectListQuery.safeParse(await searchParams);
  const query = parsed.success ? parsed.data : projectListQuery.parse({});
  const [results, chapters, impactRecords] = await Promise.all([
    searchProjects(user, false, projectListOptions(query)),
    db.chapter.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    db.project.findMany({
      where: { isDraft: false },
      select: { causeAreas: true },
      distinct: ["causeAreas"],
    }),
  ]);
  const records = results.items;
  const active = Boolean(
    query.q ||
    query.chapter_id ||
    query.stage ||
    query.project_length ||
    query.impact_area
  );

  if (
    query.chapter_id &&
    !chapters.some((chapter) => chapter.id === query.chapter_id)
  )
    notFound();
  const canCreate = canProjectAction(
    user,
    "create",
    user.chapterId ?? undefined
  );
  const chapterName = (id: string) =>
    chapters.find((chapter) => chapter.id === id)?.name;
  return (
    <ExchangePage>
      <ExchangeHeader
        title="Project Directory"
        subtitle="Every chapter's past and current projects, and the nonprofits they built them with."
        actions={
          canCreate && (
            <>
              <Link
                href="/projects/drafts"
                className="btn btn-x btn-x-outline min-h-44 px-14"
              >
                Resume a draft
              </Link>
              <Link
                href="/projects/new"
                className="btn btn-brand min-h-44 px-14"
              >
                + Add Project
              </Link>
            </>
          )
        }
      />
      <div className="mt-28">
        <ProjectListControls
          query={query}
          chapters={chapters}
          impactAreas={[
            ...new Set(impactRecords.flatMap((record) => record.causeAreas)),
          ]}
        />
        {!parsed.success && (
          <p role="alert" className="text-red mb-12">
            Those filters are not valid. Showing all published projects.
          </p>
        )}
        <section className="mb-32" aria-label="Project records">
          <div className="mb-16 flex items-baseline justify-between gap-12">
            <XHeading className="font-semibold">Project records</XHeading>
            <p className="text-x-ink text-[13px]" role="status">
              Results: {results.total}
            </p>
          </div>
          {records.length ? (
            <ul className="grid grid-cols-1 gap-25 md:grid-cols-2 xl:grid-cols-3">
              {records.map((project) => (
                <ArchiveProjectCard
                  key={project.id}
                  project={project}
                  chapterName={chapterName(project.chapterId)}
                  thumbnail={projectThumbnail(
                    project.demoMedia,
                    project.nonprofitPartnerPhoto
                  )}
                  canEdit={canProjectAction(user, "edit", project.chapterId)}
                />
              ))}
            </ul>
          ) : (
            <XCard className="p-24">
              <h3 className="text-x-navy text-[18px] font-[700]">
                {active
                  ? "No projects match these filters"
                  : "No published projects yet"}
              </h3>
              <p className="text-x-ink mt-8">
                {active
                  ? "Try another search or remove a filter."
                  : "Projects appear here after they are published."}
              </p>
              {active && (
                <Link
                  href="/projects"
                  className="btn btn-x btn-x-outline mt-16 min-h-44 px-14"
                >
                  Clear filters
                </Link>
              )}
            </XCard>
          )}
        </section>
        {results.total > 0 && (
          <nav
            aria-label="Project pages"
            className="flex flex-wrap items-center justify-between gap-12"
          >
            {results.page > 1 ? (
              <Link
                className="btn btn-x btn-x-outline min-h-44 px-14"
                href={projectsUrl({ ...query, page: results.page - 1 })}
              >
                Previous page
              </Link>
            ) : (
              <span />
            )}
            <p className="text-x-ink text-[13px]">
              Page {results.page} of {results.pages}
            </p>
            {results.page < results.pages ? (
              <Link
                className="btn btn-x btn-x-outline min-h-44 px-14"
                href={projectsUrl({ ...query, page: results.page + 1 })}
              >
                Next page
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </div>
    </ExchangePage>
  );
}
