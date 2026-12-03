"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { POSITION_LABELS } from "@/lib/directory/labels";
import { DIRECTORY_POSITIONS } from "@/lib/directory/role-mappings";
import { clampDirectorySearchPage } from "@/lib/directory/search-where";
import {
  DIRECTORY_SEARCH_DEFAULT_PAGE_SIZE,
  DIRECTORY_SEARCH_KINDS,
  DIRECTORY_SEARCH_ORDERS,
  DIRECTORY_SEARCH_SORTS,
  type DirectorySearchParams,
  serializeDirectorySearchParams,
} from "@/lib/validators/directory-search";

type ChapterOption = { id: string; name: string };

type Props = {
  params: DirectorySearchParams;
  chapters: ChapterOption[];
  total: number;
  pageCount: number;
};

/**
 * GET form keeps search/filter/sort/pageSize state in the URL. Submitting omits
 * `page` so pagination resets to 1 whenever search or filters change.
 */
export function DirectorySearchControls({
  params,
  chapters,
  total,
  pageCount,
}: Props) {
  const router = useRouter();
  // When the URL page is past the last page, navigate relative to the last
  // valid page so Previous/Next remain usable.
  const safePage = clampDirectorySearchPage(params.page, pageCount);
  const pageOutOfRange = pageCount > 0 && params.page > pageCount;

  function goToPage(page: number) {
    const next = serializeDirectorySearchParams({ ...params, page });
    router.push(next ? `/members?${next}` : "/members");
  }

  const activeFilters = [
    params.chapterId,
    params.position,
    params.graduationYear,
    params.major,
    params.location,
    params.skills?.length,
    params.interests?.length,
    params.kind !== "all" ? params.kind : null,
  ].filter(Boolean).length;
  const field = "flex min-w-0 flex-col gap-6";
  const fieldLabel = "text-x-ink text-[12px] font-semibold";

  return (
    <div className="flex flex-col gap-14">
      <form
        method="get"
        action="/members"
        aria-label="Search the directory"
        className="relative flex flex-wrap items-center gap-10"
      >
        <label className="relative min-w-0 basis-full sm:flex-1 sm:basis-0">
          <span className="sr-only">Search the directory</span>
          <Search
            aria-hidden="true"
            size={16}
            className="text-x-ink pointer-events-none absolute top-1/2 left-12 -translate-y-1/2"
          />
          <input
            name="q"
            type="search"
            enterKeyHint="search"
            defaultValue={params.q ?? ""}
            placeholder="Search names, majors, skills, locations..."
            maxLength={120}
            className="border-x-ink bg-x-card text-x-ink placeholder:text-x-ink/60 focus-visible:outline-focus h-41 w-full rounded-[7px] border pr-8 pl-36 text-[14px] focus-visible:outline-2"
          />
        </label>

        <details className="group sm:relative">
          <summary className="group btn btn-x btn-x-outline flex h-41 min-w-104 cursor-pointer list-none items-center justify-between gap-10 px-12 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-6">
              <SlidersHorizontal size={14} aria-hidden="true" />
              Filters
              {activeFilters > 0 && (
                <span className="bg-x-sky text-x-navy rounded-full px-6 text-[12px] font-semibold">
                  {activeFilters}
                </span>
              )}
            </span>
            <ChevronDown
              aria-hidden="true"
              size={15}
              className="transition-transform group-open:rotate-180"
            />
          </summary>
          <div className="border-x-line bg-x-card text-x-ink absolute inset-x-0 top-[calc(100%+8px)] z-30 grid grid-cols-1 gap-14 rounded-[7px] border p-16 shadow-[0_8px_24px_rgba(35,51,68,0.14)] sm:inset-x-auto sm:right-0 sm:w-[min(560px,calc(100vw-48px))] sm:grid-cols-2">
            <label className={field}>
              <span className={fieldLabel}>Chapter</span>
              <select name="chapterId" defaultValue={params.chapterId ?? ""}>
                <option value="">All chapters</option>
                {chapters.map((chapter) => (
                  <option key={chapter.id} value={chapter.id}>
                    {chapter.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={field}>
              <span className={fieldLabel}>Role</span>
              <select name="position" defaultValue={params.position ?? ""}>
                <option value="">All roles</option>
                {DIRECTORY_POSITIONS.map((position) => (
                  <option key={position} value={position}>
                    {POSITION_LABELS[position]}
                  </option>
                ))}
              </select>
            </label>
            <label className={field}>
              <span className={fieldLabel}>Members or alumni</span>
              <select name="kind" defaultValue={params.kind}>
                {DIRECTORY_SEARCH_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {kind === "all"
                      ? "Members and alumni"
                      : kind === "member"
                        ? "Members"
                        : "Alumni"}
                  </option>
                ))}
              </select>
            </label>
            <label className={field}>
              <span className={fieldLabel}>Graduation year</span>
              <input
                name="graduationYear"
                type="number"
                inputMode="numeric"
                defaultValue={params.graduationYear ?? ""}
                placeholder="e.g. 2026"
              />
            </label>
            <label className={field}>
              <span className={fieldLabel}>Major</span>
              <input
                name="major"
                defaultValue={params.major ?? ""}
                placeholder="e.g. Information Science"
                maxLength={120}
              />
            </label>
            <label className={field}>
              <span className={fieldLabel}>Location</span>
              <input
                name="location"
                defaultValue={params.location ?? ""}
                placeholder="e.g. Ithaca"
                maxLength={120}
              />
            </label>
            {/*
              Comma-separated rather than a tag widget: this is a plain GET
              form, and a native input cannot submit a repeated key. The parser
              accepts both spellings, so a pasted ?skills=a&skills=b URL works.
            */}
            <label className={field}>
              <span className={fieldLabel}>Skills (has all)</span>
              <input
                name="skills"
                defaultValue={(params.skills ?? []).join(", ")}
                placeholder="e.g. React, Figma"
                maxLength={120}
              />
            </label>
            <label className={field}>
              <span className={fieldLabel}>Interests (has all)</span>
              <input
                name="interests"
                defaultValue={(params.interests ?? []).join(", ")}
                placeholder="e.g. Civic tech"
                maxLength={120}
              />
            </label>
            <label className={field}>
              <span className={fieldLabel}>Sort by</span>
              <select name="sort" defaultValue={params.sort}>
                {DIRECTORY_SEARCH_SORTS.map((sort) => (
                  <option key={sort} value={sort}>
                    {sort === "name" ? "Name" : "Graduation year"}
                  </option>
                ))}
              </select>
            </label>
            <label className={field}>
              <span className={fieldLabel}>Order</span>
              <select name="order" defaultValue={params.order}>
                {DIRECTORY_SEARCH_ORDERS.map((order) => (
                  <option key={order} value={order}>
                    {order === "asc"
                      ? "A to Z / oldest first"
                      : "Z to A / newest first"}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap items-center justify-between gap-10 sm:col-span-2">
              <Link
                href="/members"
                className="text-x-navy text-[13px] hover:underline"
              >
                Clear all
              </Link>
              <button type="submit" className="btn btn-brand h-41 px-16">
                Apply filters
              </button>
            </div>
          </div>
        </details>

        {params.pageSize !== DIRECTORY_SEARCH_DEFAULT_PAGE_SIZE ? (
          <input type="hidden" name="pageSize" value={params.pageSize} />
        ) : null}
      </form>

      <div className="text-x-ink/80 flex flex-wrap items-center justify-between gap-8 text-[13px]">
        <span>
          {total === 0
            ? "No matching people"
            : `${total.toLocaleString()} ${total === 1 ? "person" : "people"}`}
          {pageCount > 0 ? ` · Page ${safePage} of ${pageCount}` : null}
          {pageOutOfRange
            ? ` · Requested page ${params.page} is out of range`
            : null}
        </span>
        {pageCount > 1 || pageOutOfRange ? (
          <div className="flex items-center gap-8">
            <button
              type="button"
              className="btn btn-x btn-x-outline h-32 px-12 disabled:opacity-40"
              disabled={safePage <= 1}
              onClick={() => goToPage(safePage - 1)}
            >
              Previous
            </button>
            {pageOutOfRange ? (
              <button
                type="button"
                className="btn btn-x btn-x-outline h-32 px-12"
                onClick={() => goToPage(pageCount)}
              >
                Go to last page
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-x btn-x-outline h-32 px-12 disabled:opacity-40"
              disabled={safePage >= pageCount}
              onClick={() => goToPage(safePage + 1)}
            >
              Next
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
