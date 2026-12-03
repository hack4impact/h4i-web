"use client";

import { useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, ChevronDown } from "lucide-react";
import {
  projectSortLabels,
  projectLengthLabels,
  projectsUrl,
  type ProjectListQuery,
} from "@/lib/projects/sort";
import { stages } from "@/lib/projects/validation";
const control =
  "border-x-line bg-x-card text-x-ink min-h-44 w-full rounded-[7px] border px-8 text-[14px] focus-visible:outline-2 focus-visible:outline-focus";
// White button with the ink border, like the Exchange's Filters button.
const toolbarButton =
  "group btn btn-x btn-x-outline flex min-h-44 cursor-pointer list-none items-center justify-between gap-12 px-12 [&::-webkit-details-marker]:hidden";
const panel =
  "border-x-line bg-x-card text-x-ink absolute inset-x-0 top-[calc(100%+8px)] z-30 space-y-16 rounded-[7px] border p-16 shadow-[0_8px_24px_rgba(35,51,68,0.14)] sm:inset-x-auto sm:right-0";
const panelLabel = "block text-[12px] font-semibold";

export function ProjectListControls({
  query,
  chapters,
  impactAreas,
}: {
  query: ProjectListQuery;
  chapters: { id: string; name: string }[];
  impactAreas: string[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const restoreFocus = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );
  useEffect(() => {
    if (search.current && document.activeElement !== search.current)
      search.current.value = query.q ?? "";
    if (restoreFocus.current) {
      search.current?.focus();
      restoreFocus.current = false;
    }
  }, [
    query.q,
    query.chapter_id,
    query.stage,
    query.project_length,
    query.impact_area,
  ]);
  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      form.current?.querySelectorAll("details[open]").forEach((element) => {
        if (!element.contains(event.target as Node))
          element.removeAttribute("open");
      });
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);
  function apply() {
    if (timer.current) clearTimeout(timer.current);
    if (!form.current) return;
    const values = Object.fromEntries(new FormData(form.current)) as Record<
      string,
      string
    >;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(values))
      if (value.trim()) params.set(key, value.trim());
    startTransition(() =>
      router.replace(`/projects?${params}`, { scroll: false })
    );
  }
  const chips = [
    query.q ? { key: "q" as const, label: `Search: ${query.q}` } : null,
    query.chapter_id
      ? {
          key: "chapter_id" as const,
          label: `Chapter: ${chapters.find((c) => c.id === query.chapter_id)?.name ?? query.chapter_id}`,
        }
      : null,
    query.stage
      ? { key: "stage" as const, label: `Stage: ${query.stage}` }
      : null,
    query.project_length
      ? {
          key: "project_length" as const,
          label: `Length: ${projectLengthLabels[query.project_length]}`,
        }
      : null,
    query.impact_area
      ? { key: "impact_area" as const, label: `Impact: ${query.impact_area}` }
      : null,
  ].filter((chip) => chip !== null);
  return (
    <div className="mb-24 space-y-12">
      <form
        ref={form}
        action="/projects"
        method="get"
        aria-label="Search and filter projects"
        onSubmit={(event) => {
          event.preventDefault();
          // Close the Filter/Sort panel so it doesn't stay over the results
          // (and the "Clear filters" chip) after applying.
          form.current
            ?.querySelectorAll("details[open]")
            .forEach((element) => element.removeAttribute("open"));
          apply();
        }}
        className="relative flex min-w-0 flex-wrap items-center justify-end gap-12"
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          const open = form.current?.querySelector("details[open]");
          if (open) {
            event.preventDefault();
            open.removeAttribute("open");
            open.querySelector("summary")?.focus();
          }
        }}
      >
        <label className="relative min-w-0 basis-full sm:flex-1 sm:basis-0">
          <span className="sr-only">Search projects or chapters</span>
          <Search
            aria-hidden="true"
            size={16}
            className="text-x-ink pointer-events-none absolute top-1/2 left-12 -translate-y-1/2"
          />
          <input
            ref={search}
            type="search"
            aria-label="Search projects or chapters"
            name="q"
            defaultValue={query.q ?? ""}
            maxLength={200}
            list="project-chapter-suggestions"
            aria-describedby="project-search-help"
            className="border-x-ink bg-x-card text-x-ink focus-visible:outline-focus placeholder:text-x-ink/60 min-h-44 w-full rounded-[7px] border pr-8 pl-36 text-[14px] focus-visible:outline-2"
            placeholder="Search projects, partners, chapters..."
            onChange={() => {
              if (timer.current) clearTimeout(timer.current);
              timer.current = setTimeout(apply, 350);
            }}
          />
          <datalist id="project-chapter-suggestions">
            {chapters.map((c) => (
              <option key={c.id} value={c.name} />
            ))}
          </datalist>
          <span id="project-search-help" className="sr-only">
            Results update as you type. Chapter names are suggested; you can
            also select a chapter in Filter.
          </span>
        </label>
        <details name="project-toolbar" className="group sm:relative">
          <summary className={`${toolbarButton} min-w-104`}>
            Filter{" "}
            <ChevronDown
              aria-hidden="true"
              size={16}
              className="transition-transform group-open:rotate-180"
            />
          </summary>
          <div className={`${panel} sm:w-320`} aria-label="Project filters">
            <label className="block min-w-0 space-y-6">
              <span className={panelLabel}>Chapter</span>
              <select
                name="chapter_id"
                aria-label="Chapter"
                className={control}
                value={query.chapter_id ?? ""}
                onChange={apply}
              >
                <option value="">All chapters</option>
                {chapters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block min-w-0 space-y-6">
              <span className={panelLabel}>Stage</span>
              <select
                name="stage"
                aria-label="Stage"
                className={control}
                value={query.stage ?? ""}
                onChange={apply}
              >
                <option value="">All stages</option>
                {stages.map((s) => (
                  <option key={s} value={s}>
                    {s[0].toUpperCase() + s.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block min-w-0 space-y-6">
              <span className={panelLabel}>Project length</span>
              <select
                name="project_length"
                aria-label="Project length"
                className={control}
                value={query.project_length ?? ""}
                onChange={apply}
              >
                <option value="">All lengths</option>
                {Object.entries(projectLengthLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block min-w-0 space-y-6">
              <span className={panelLabel}>Impact area</span>
              <select
                name="impact_area"
                aria-label="Impact area"
                className={control}
                value={query.impact_area ?? ""}
                onChange={apply}
              >
                <option value="">All impact areas</option>
                {[
                  ...new Set([
                    ...impactAreas,
                    ...(query.impact_area ? [query.impact_area] : []),
                  ]),
                ]
                  .sort()
                  .map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
              </select>
            </label>

            <button type="submit" className="btn btn-brand min-h-44 w-full">
              Apply filters
            </button>
          </div>
        </details>
        <details name="project-toolbar" className="group sm:relative">
          <summary className={`${toolbarButton} min-w-104`}>
            Sort{" "}
            <ChevronDown
              aria-hidden="true"
              size={16}
              className="transition-transform group-open:rotate-180"
            />
          </summary>
          <div className={`${panel} sm:w-256`} aria-label="Project sorting">
            <label className="block min-w-0 space-y-6">
              <span className={panelLabel}>Sort projects</span>
              <select
                name="sort"
                aria-label="Sort projects"
                className={control}
                value={query.sort}
                onChange={apply}
              >
                {Object.entries(projectSortLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </details>
        <input type="hidden" name="page_size" value={query.page_size} />
      </form>
      <p
        role="status"
        aria-live="polite"
        className={pending ? "text-x-ink/70 text-[13px]" : "sr-only"}
      >
        {pending ? "Updating projects…" : ""}
      </p>
      {!!chips.length && (
        <div
          aria-label="Active filters"
          className="flex flex-wrap items-center gap-8"
        >
          {chips.map((chip) => (
            <Link
              key={chip.key}
              href={projectsUrl({ ...query, [chip.key]: undefined, page: 1 })}
              className="bg-x-sky text-x-skill-fg inline-flex min-h-44 max-w-full items-center rounded-[7px] px-12 text-[13px] font-semibold break-words hover:brightness-95"
              aria-label={`Remove ${chip.label}`}
              onClick={() => {
                restoreFocus.current = true;
                if (timer.current) clearTimeout(timer.current);
              }}
            >
              {chip.label} ×
            </Link>
          ))}
          <Link
            href={projectsUrl({ sort: query.sort, page_size: query.page_size })}
            className="text-x-navy inline-flex min-h-44 items-center px-8 text-[13px] underline-offset-2 hover:underline"
            onClick={() => {
              restoreFocus.current = true;
              if (timer.current) clearTimeout(timer.current);
            }}
          >
            Clear filters
          </Link>
        </div>
      )}
    </div>
  );
}
