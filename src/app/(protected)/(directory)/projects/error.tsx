"use client";

import Link from "next/link";

export default function ProjectsError({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="bg-x-canvas text-x-ink h-full p-24">
      <div className="border-x-line bg-x-card mx-auto max-w-[560px] space-y-16 rounded-[7px] border p-24">
        <h1 className="text-x-navy text-[21px] font-[700]">
          Projects could not be loaded
        </h1>
        <p className="text-[14px]">
          Please try again. If the problem continues, contact an administrator.
        </p>
        <div className="flex flex-wrap gap-12">
          <button className="btn btn-brand min-h-44 px-16" onClick={retry}>
            Try again
          </button>
          <Link
            className="btn btn-x btn-x-outline min-h-44 px-16"
            href="/projects"
          >
            Back to projects
          </Link>
        </div>
      </div>
    </div>
  );
}
