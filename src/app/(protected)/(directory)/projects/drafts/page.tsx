import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import {
  ExchangeHeader,
  ExchangePage,
  XCard,
} from "@/components/exchange/ExchangeShell";
import { StagePill } from "@/components/projects/ArchiveProjectCard";
import { requireRole } from "@/lib/auth/guards";
import { EDITOR_ROLES } from "@/lib/auth/roles";
import { listDraftProjects } from "@/lib/projects/service";
import { db } from "@/lib/db";

export default async function DraftsPage() {
  const { user } = await requireRole(EDITOR_ROLES);
  const [drafts, chapters] = await Promise.all([
    listDraftProjects(user),
    db.chapter.findMany({ select: { id: true, name: true } }),
  ]);
  return (
    <ExchangePage className="max-w-[1100px]">
      <Link
        href="/projects"
        className="text-x-ink hover:text-x-navy inline-flex items-center gap-6 text-[13px]"
      >
        <ArrowLeft size={14} aria-hidden="true" />
        Back to published projects
      </Link>
      <ExchangeHeader
        title="Project drafts"
        subtitle="Unpublished work available to you. Drafts are never shown on the project dashboard."
      />
      {drafts.length ? (
        <XCard className="mt-28 p-0">
          <ul className="divide-x-line divide-y">
            {drafts.map((project) => (
              <li
                key={project.id}
                className="flex flex-wrap items-center justify-between gap-12 px-20 py-16"
              >
                <div className="min-w-0">
                  <h2 className="text-x-navy text-[16px] font-[700] break-words">
                    {project.name || "Untitled project"}
                  </h2>
                  <div className="text-x-ink mt-6 flex flex-wrap items-center gap-8 text-[12px]">
                    <StagePill stage={project.stage} />
                    {
                      chapters.find(
                        (chapter) => chapter.id === project.chapterId
                      )?.name
                    }
                  </div>
                </div>
                <Link
                  className="btn btn-x btn-x-outline min-h-36 px-14"
                  href={`/projects/${encodeURIComponent(project.id)}/edit`}
                >
                  Resume draft
                </Link>
              </li>
            ))}
          </ul>
        </XCard>
      ) : (
        <XCard className="mt-28 p-24">
          <p className="text-x-ink">No drafts are available.</p>
        </XCard>
      )}
    </ExchangePage>
  );
}
