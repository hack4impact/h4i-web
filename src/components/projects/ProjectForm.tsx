"use client";

import { useState, type ReactNode, type MouseEvent } from "react";
import { ChevronRight, ImagePlus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { DeleteProject } from "./DeleteProject";
import { useRouter } from "next/navigation";
import { useProjectDraft } from "./useProjectDraft";
import { MemberPicker, PartnerPicker } from "./ReferencePickers";
import type { MemberReference } from "@/lib/projects/references";
import { ExchangePage } from "@/components/exchange/ExchangeShell";
import { Button } from "@/components/ui/Button";
import {
  draftErrors,
  draftFieldPath,
  errorSection,
  formValue,
  type ProjectFormValue,
} from "@/lib/projects/form";
import { projectClient, ProjectRequestError } from "@/lib/projects/client";
import {
  requiredByStage,
  stages,
  type ProjectPatch,
} from "@/lib/projects/validation";

const control =
  "border-x-line bg-x-card focus-visible:outline-focus w-full rounded-4 border px-12 py-8 focus-visible:outline-2 disabled:opacity-60";
const stageLabels = {
  design: "Design",
  development: "Development",
  launched: "Launched",
  maintenance: "Maintenance",
};
const labels: Record<string, string> = {
  name: "Project name",
  chapterId: "Chapter",
  tagline: "Tagline",
  nonprofitPartner: "Nonprofit partner",
  nonprofitPartnerName: "Nonprofit partner",
  startDate: "Start date",
  endDate: "End date",
  problemStatement: "Problem statement",
  goalStatement: "Project goal",
  teamMembers: "Team members",
  solutionDescription: "Solution",
  resourceLinks: "Resource links",
  demoMedia: "Photos and videos",
};
function fieldLabel(field: string) {
  const parts = field.split(".");
  if (parts[0] === "teamMembers" && /^\d+$/.test(parts[1] || ""))
    return parts[2] === "role"
      ? `Role for team member ${Number(parts[1]) + 1}`
      : `Team member ${Number(parts[1]) + 1}`;
  if (parts[0] === "resourceLinks" && /^\d+$/.test(parts[1] || ""))
    return `URL for resource link ${Number(parts[1]) + 1}`;
  return labels[field] || "Project field";
}
function fieldId(name: string) {
  return `project-${name.replaceAll(".", "-")}`;
}
function Field({
  name,
  label,
  required,
  error,
  hint,
  hideLabel = false,
  children,
}: {
  name: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  hideLabel?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 space-y-6">
      <label
        htmlFor={fieldId(name)}
        className={
          hideLabel ? "sr-only" : "text-x-ink block text-[13px] font-semibold"
        }
      >
        {label}
        {required && (
          <span className="text-red ml-4" title="Required to publish">
            *<span className="sr-only"> required to publish</span>
          </span>
        )}
      </label>
      {children}
      {hint && !error && <p className="text-x-ink/70 text-[12px]">{hint}</p>}
      {error && (
        <p id={`${fieldId(name)}-error`} className="text-red text-[13px]">
          {error}
        </p>
      )}
    </div>
  );
}
// A form section from the SP26 design: no box, just a heading, a one-line
// description and the fields. A section with errors gets a red rule.
function Section({
  id,
  title,
  description,
  children,
  errors = {},
}: {
  id: string;
  title: string;
  description: string;
  errors?: Record<string, string>;
  children: ReactNode;
}) {
  const invalid = Object.keys(errors).some(
    (field) => errorSection(field) === Number(id.slice(-1))
  );
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`scroll-mt-16 space-y-20 pt-8 ${invalid ? "border-red border-l-2 pl-16" : ""}`}
    >
      <div>
        <h2
          id={`${id}-title`}
          className="text-x-navy text-[24px] leading-[30px] font-[700] tracking-[-0.41px]"
        >
          {title}
        </h2>
        <p className="text-x-ink/75 mt-4 text-[13px]">{description}</p>
      </div>
      {children}
    </section>
  );
}

// "Add files here" drop area wrapping a native file input.
function DropZone({
  id,
  label,
  accept,
  multiple = false,
  onFiles,
}: {
  id: string;
  label: string;
  accept: string;
  multiple?: boolean;
  onFiles: (files: FileList | null) => void;
}) {
  return (
    <label
      htmlFor={id}
      className="border-x-line bg-x-panel text-x-ink hover:border-x-ink has-[:focus-visible]:outline-focus flex min-h-120 cursor-pointer flex-col items-center justify-center gap-6 rounded-[7px] border border-dashed px-16 py-20 text-center text-[13px] has-[:focus-visible]:outline-2"
    >
      <ImagePlus size={26} aria-hidden="true" className="text-x-navy" />
      <span className="font-semibold">Add files here</span>
      <span className="text-x-ink/70 text-[12px]">{label}</span>
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(event) => {
          onFiles(event.target.files);
          event.target.value = "";
        }}
      />
    </label>
  );
}

const iconButton =
  "text-x-ink hover:text-red focus-visible:outline-focus flex h-36 w-36 shrink-0 items-center justify-center rounded-[7px] focus-visible:outline-2";
const addRowButton =
  "btn btn-x btn-x-outline h-41 w-full gap-6 disabled:opacity-60";
function Tags({
  name,
  value,
  onChange,
  disabled,
  tone,
  placeholder,
}: {
  name: string;
  value: string[];
  onChange: (tags: string[]) => void;
  disabled: boolean;
  tone: "skill" | "category";
  placeholder: string;
}) {
  const [text, setText] = useState("");
  function commit() {
    const next = [...value];
    for (const tag of text
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean))
      if (
        !next.some((existing) => existing.toLowerCase() === tag.toLowerCase())
      )
        next.push(tag.slice(0, 100));
    onChange(next.slice(0, 100));
    setText("");
  }
  return (
    <div className="border-x-line bg-x-card focus-within:outline-focus flex min-h-36 flex-wrap items-center gap-6 rounded-[7px] border px-6 py-4 focus-within:outline-2">
      {value.map((tag) => (
        <button
          key={tag}
          type="button"
          className={`inline-flex h-23 items-center gap-4 rounded-[7px] px-8 text-[12px] font-semibold ${tone === "skill" ? "bg-x-sky text-x-skill-fg" : "bg-x-cat-bg text-x-cat-fg"}`}
          aria-label={`Remove ${tag}`}
          disabled={disabled}
          onClick={() => onChange(value.filter((item) => item !== tag))}
        >
          <span aria-hidden="true">×</span>
          {tag}
        </button>
      ))}
      <input
        id={fieldId(name)}
        className="text-x-ink placeholder:text-x-ink/50 h-26 min-w-120 flex-1 border-0 bg-transparent px-4 text-[14px] outline-none"
        value={text}
        maxLength={100}
        placeholder={placeholder}
        onChange={(event) => setText(event.target.value)}
        onBlur={() => {
          if (text.trim()) commit();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === ",") {
            event.preventDefault();
            commit();
          }
        }}
      />
    </div>
  );
}

export function ProjectForm({
  initial,
  projectId: initialId = null,
  isDraft: initialDraft = true,
  chapters,
  members,
  canDelete = false,
}: {
  initial?: ProjectPatch;
  projectId?: string | null;
  isDraft?: boolean;
  chapters: { id: string; name: string }[];
  members: MemberReference[];
  canDelete?: boolean;
}) {
  const [value, setValue] = useState(() =>
    formValue({
      chapterId: chapters.length === 1 ? chapters[0].id : "",
      ...initial,
    })
  );
  const [memberOptions, setMemberOptions] = useState(members);
  const isDraft = initialDraft;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [accessLost, setAccessLost] = useState(false);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const draft = useProjectDraft(
    value,
    initialId,
    busy || deleteOpen || accessLost
  );
  const projectId = draft.id;
  const locked = busy || deleteOpen || draft.blocked || accessLost;
  const required: readonly string[] = requiredByStage[value.stage];
  function update<K extends keyof ProjectFormValue>(
    name: K,
    next: ProjectFormValue[K]
  ) {
    setValue((previous) => ({ ...previous, [name]: next }));
    setErrors({});
    setMessage("");
  }
  function inputProps(name: keyof ProjectFormValue) {
    return {
      id: fieldId(name),
      className: control,
      "aria-invalid": Boolean(errors[name]),
      "aria-required": required.includes(name),
      "aria-describedby": errors[name] ? `${fieldId(name)}-error` : undefined,
    };
  }
  function report(error: unknown) {
    if (error instanceof ProjectRequestError) {
      if ([401, 403, 404].includes(error.status)) {
        setAccessLost(true);
        setMessage(
          "Your access changed or this project is no longer available. Changes were not saved. Reload to refresh your access."
        );
        return;
      }
      const missing = error.details?.missingFields;
      if (missing)
        setErrors(
          Object.fromEntries(
            missing.map((key) => {
              const field =
                key === "nonprofitPartner"
                  ? "nonprofitPartnerName"
                  : draftFieldPath(value, key);
              return [
                field,
                `${fieldLabel(field)} is required to publish at ${stageLabels[value.stage]}.`,
              ];
            })
          )
        );
      else if (error.details?.fieldErrors)
        setErrors(
          Object.fromEntries(
            Object.entries(error.details.fieldErrors).map(([key, messages]) => [
              key,
              messages.join(" "),
            ])
          )
        );
      setMessage(error.message);
    } else
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not save. Please try again."
      );
  }
  async function save(publish: boolean) {
    const invalid = draftErrors(value);
    setErrors(invalid);
    if (Object.keys(invalid).length) {
      setMessage("Check the fields below. Your changes have not been saved.");
      return;
    }
    draft.suspend();
    setBusy(true);
    setMessage(publish ? "Saving and publishing…" : "Saving draft…");
    try {
      const saved = await draft.save();
      if (publish) {
        await draft.publish();
        if (draft.isActive()) {
          router.push(`/projects/${encodeURIComponent(saved.id)}`);
          router.refresh();
        }
      } else setMessage("");
    } catch (error) {
      report(error);
    } finally {
      draft.resume();
      setBusy(false);
    }
  }
  async function upload(
    files: FileList | null,
    purpose: "demo" | "partner-photo" = "demo"
  ) {
    if (!files?.length) return;
    const selectedFiles = Array.from(files);
    if (!value.name.trim() || !value.chapterId) {
      setMessage("Enter a project name and chapter before uploading media.");
      return;
    }
    if (
      purpose === "demo" &&
      value.demoMedia.length + selectedFiles.length > 50
    ) {
      setMessage("A project may have up to 50 media files.");
      return;
    }
    draft.suspend();
    setBusy(true);
    setMessage("Uploading media…");
    const uploaded: string[] = [];
    try {
      const id = await draft.ensureId();
      for (const file of selectedFiles)
        uploaded.push((await projectClient.upload(id, file, purpose)).url);
      setMessage("");
    } catch (error) {
      report(error);
    } finally {
      if (uploaded.length)
        setValue((previous) => ({
          ...previous,
          ...(purpose === "partner-photo"
            ? { nonprofitPartnerPhoto: uploaded[0] }
            : { demoMedia: [...previous.demoMedia, ...uploaded] }),
        }));
      draft.resume();
      setBusy(false);
    }
  }
  async function leave(
    event: MouseEvent<HTMLAnchorElement>,
    target = "/projects"
  ) {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    )
      return;
    event.preventDefault();
    if (busy) return;
    if (draft.blocked || accessLost || !draft.dirty) {
      router.push(target);
      return;
    }
    const invalid = draftErrors(value);
    if (Object.keys(invalid).length) {
      setErrors(invalid);
      setMessage(
        "Check these fields before leaving so your changes can be saved."
      );
      return;
    }
    draft.suspend();
    setBusy(true);
    try {
      await draft.save();
      if (draft.isActive()) {
        router.push(target);
        router.refresh();
      }
    } catch (error) {
      report(error);
    } finally {
      draft.resume();
      setBusy(false);
    }
  }
  // Cancel goes back to where the edit started: the project, or the directory
  // for a project that was never saved.
  const cancelHref = initialId
    ? `/projects/${encodeURIComponent(initialId)}`
    : "/projects";
  if (!chapters.length)
    return (
      <ExchangePage className="space-y-16">
        <h1 className="font-display text-x-navy text-[40px] font-[700] italic">
          Chapter assignment needed
        </h1>
        <p>
          A National Admin must assign you a chapter before you can add
          projects.
        </p>
        <Link
          href="/projects"
          onClick={(event) => void leave(event)}
          className="underline"
        >
          Back to projects
        </Link>
      </ExchangePage>
    );
  return (
    <ExchangePage className="max-w-[1100px] pb-0">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void save(false);
        }}
        className="space-y-32"
      >
        <header className="space-y-24">
          <div className="flex flex-wrap items-center justify-between gap-12 text-[13px]">
            <nav aria-label="Breadcrumb">
              <ol className="text-x-ink flex flex-wrap items-center gap-6">
                <li>
                  <Link
                    href="/projects"
                    onClick={(event) => void leave(event)}
                    className="hover:text-x-navy"
                  >
                    Project Directory
                  </Link>
                </li>
                {projectId && value.name.trim() && (
                  <>
                    <ChevronRight size={14} aria-hidden="true" />
                    <li className="max-w-[24ch] truncate">{value.name}</li>
                  </>
                )}
                <ChevronRight size={14} aria-hidden="true" />
                <li aria-current="page" className="text-x-navy font-semibold">
                  {initialId ? "Edit" : "New project"}
                </li>
              </ol>
            </nav>
            <p
              role="status"
              aria-live="polite"
              className="text-x-ink/80 flex items-center gap-6"
            >
              {!message && !draft.error && /saved/i.test(draft.status) && (
                <span
                  aria-hidden="true"
                  className="h-7 w-7 rounded-full bg-(--color-x-green-fg)"
                />
              )}
              {message ||
                (draft.error && !draft.blocked
                  ? `${draft.status}: ${draft.error.message}`
                  : draft.status)}
            </p>
          </div>
          <div>
            <h1 className="font-display text-x-navy text-[40px] leading-[1.1] font-[700] italic md:text-[48px]">
              {initialId ? "Edit Project Details" : "Add a Project"}
            </h1>
            <p className="text-x-ink mt-10 max-w-[62ch] text-[14px] leading-[20px]">
              Fill in what you can. Fields adapt to the project&apos;s stage,
              and you can save a draft and come back later.
              {!isDraft &&
                " This project is published; changes stay private until you publish them."}
            </p>
          </div>
        </header>
        {Object.keys(errors).length > 0 && (
          <div
            role="alert"
            className="border-red bg-x-card rounded-[7px] border p-16 text-[14px]"
          >
            <p className="mb-8 font-semibold">Please review these fields:</p>
            <ul className="list-inside list-disc space-y-2">
              {Object.entries(errors).map(([key, error]) => (
                <li key={key}>
                  <a
                    className="underline"
                    href={`#${fieldId(key === "nonprofitPartner" ? "nonprofitPartnerName" : key)}`}
                  >
                    {error}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
        <fieldset disabled={locked} className="min-w-0 space-y-48">
          <Section
            errors={errors}
            id="project-section-0"
            title="Basics"
            description="The headline information shown on the project card and at the top of the detail page."
          >
            <div className="grid grid-cols-1 gap-20 sm:grid-cols-2">
              <Field
                name="name"
                label="Project name"
                required
                error={errors.name}
              >
                <input
                  {...inputProps("name")}
                  value={value.name}
                  maxLength={200}
                  onChange={(event) => update("name", event.target.value)}
                />
              </Field>
              <Field
                name="chapterId"
                label="Chapter"
                required
                error={errors.chapterId}
              >
                <select
                  {...inputProps("chapterId")}
                  value={value.chapterId}
                  disabled={chapters.length === 1}
                  onChange={(event) => update("chapterId", event.target.value)}
                >
                  <option value="">Select a chapter</option>
                  {chapters.map((chapter) => (
                    <option key={chapter.id} value={chapter.id}>
                      {chapter.name}
                    </option>
                  ))}
                </select>
                {chapters.length === 1 && (
                  <p className="text-x-ink/70">Assigned to your chapter.</p>
                )}
              </Field>
            </div>
            <fieldset className="space-y-8">
              <legend className="text-x-ink mb-8 text-[13px] font-semibold">
                Stage
                <span className="text-red ml-4" aria-hidden="true">
                  *
                </span>
              </legend>
              <ol className="bg-x-panel border-x-line grid grid-cols-2 gap-4 rounded-[7px] border p-4 sm:grid-cols-4">
                {stages.map((stage) => {
                  const active = value.stage === stage;
                  return (
                    <li key={stage}>
                      <button
                        type="button"
                        aria-pressed={active}
                        className={`focus-visible:outline-focus flex w-full flex-col items-center gap-4 rounded-[5px] px-12 py-8 text-[13px] focus-visible:outline-2 ${active ? "bg-x-card text-x-navy font-semibold shadow-[0_1px_3px_rgba(35,51,68,0.15)]" : "text-x-ink/75 hover:text-x-navy"}`}
                        onClick={() => update("stage", stage)}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-7 w-7 rounded-full ${active ? "bg-(--color-x-blue)" : "bg-x-ink/40"}`}
                        />
                        {stageLabels[stage]}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <p className="text-x-ink/70 text-[12px]">
                Stage decides which sections below are required. You can change
                it as the project moves along.
              </p>
            </fieldset>
            <Field
              name="tagline"
              label="Tagline"
              required
              error={errors.tagline}
            >
              <input
                {...inputProps("tagline")}
                aria-describedby="project-tagline-counter"
                value={value.tagline || ""}
                maxLength={180}
                onChange={(event) => update("tagline", event.target.value)}
              />
              <p
                id="project-tagline-counter"
                className="text-x-ink/70 text-right text-[12px]"
              >
                {value.tagline?.length || 0}/180 characters
              </p>
            </Field>
            <div className="grid grid-cols-1 gap-20 sm:grid-cols-2">
              <Field
                name="techStack"
                label="Tech stack"
                error={errors.techStack}
                hint="Frameworks, languages, services. Press Enter to add."
              >
                <Tags
                  name="techStack"
                  value={value.techStack}
                  disabled={locked}
                  tone="skill"
                  placeholder="Add tech…"
                  onChange={(tags) => update("techStack", tags)}
                />
              </Field>
              <Field
                name="causeAreas"
                label="Cause areas"
                error={errors.causeAreas}
                hint="Issue areas the nonprofit serves."
              >
                <Tags
                  name="causeAreas"
                  value={value.causeAreas}
                  disabled={locked}
                  tone="category"
                  placeholder="Add cause…"
                  onChange={(tags) => update("causeAreas", tags)}
                />
              </Field>
            </div>
          </Section>
          <Section
            errors={errors}
            id="project-section-1"
            title="Nonprofit & Timeline"
            description="Who the project was for and when it ran."
          >
            <Field
              name="nonprofitPartnerName"
              label="Nonprofit partner name"
              required
              error={errors.nonprofitPartner || errors.nonprofitPartnerName}
            >
              <PartnerPicker
                id={fieldId("nonprofitPartnerName")}
                name={value.nonprofitPartnerName || ""}
                selectedId={value.nonprofitPartnerId}
                error={errors.nonprofitPartnerName || errors.nonprofitPartner}
                onChange={(partner) => {
                  setValue((previous) => ({
                    ...previous,
                    nonprofitPartnerId: partner.id || null,
                    nonprofitPartnerName: partner.name,
                    nonprofitPartnerPhoto: partner.id
                      ? partner.photo
                      : previous.nonprofitPartnerId
                        ? null
                        : previous.nonprofitPartnerPhoto,
                  }));
                  setErrors({});
                  setMessage("");
                }}
              />
            </Field>
            <Field
              name="nonprofitPartnerPhoto"
              label="Nonprofit partner logo or photo (optional)"
              error={errors.nonprofitPartnerPhoto}
            >
              {value.nonprofitPartnerPhoto ? (
                <div className="border-x-line bg-x-card flex flex-wrap items-center gap-12 rounded-[7px] border p-12">
                  <MediaPreview src={value.nonprofitPartnerPhoto} index={-1} />
                  <Button
                    type="button"
                    variant="x-outline"
                    className="h-36 px-12"
                    onClick={() => update("nonprofitPartnerPhoto", null)}
                  >
                    Remove partner photo
                  </Button>
                </div>
              ) : (
                <DropZone
                  id={fieldId("nonprofitPartnerPhoto")}
                  label="PNG, JPEG, WebP or GIF"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onFiles={(files) => void upload(files, "partner-photo")}
                />
              )}
            </Field>
            <div className="grid grid-cols-1 gap-20 sm:grid-cols-2">
              <Field
                name="startDate"
                label="Start date"
                required
                error={errors.startDate}
              >
                <input
                  {...inputProps("startDate")}
                  type="date"
                  value={value.startDate || ""}
                  onChange={(event) => update("startDate", event.target.value)}
                />
              </Field>
              <Field name="endDate" label="End date" error={errors.endDate}>
                <input
                  {...inputProps("endDate")}
                  type="date"
                  min={value.startDate || undefined}
                  value={value.endDate || ""}
                  onChange={(event) => update("endDate", event.target.value)}
                />
                <p className="text-x-ink/70 text-[12px]">
                  Leave blank if ongoing.
                </p>
              </Field>
            </div>
          </Section>
          <Section
            errors={errors}
            id="project-section-2"
            title="Project Goal"
            description="Anchors the project to who it was for and why it happened."
          >
            <Field
              name="problemStatement"
              label="What problem were you solving?"
              required
              error={errors.problemStatement}
            >
              <textarea
                {...inputProps("problemStatement")}
                rows={5}
                maxLength={20000}
                value={value.problemStatement || ""}
                onChange={(event) =>
                  update("problemStatement", event.target.value)
                }
              />
            </Field>
            <Field
              name="goalStatement"
              label="What was your goal?"
              required
              error={errors.goalStatement}
            >
              <textarea
                {...inputProps("goalStatement")}
                rows={5}
                maxLength={20000}
                value={value.goalStatement || ""}
                onChange={(event) =>
                  update("goalStatement", event.target.value)
                }
              />
            </Field>
          </Section>
          <Section
            errors={errors}
            id="project-section-3"
            title="Team Members"
            description="Leads, designers and developers who built the project."
          >
            <div id={fieldId("teamMembers")} className="space-y-12">
              <p className="text-x-ink text-[13px] font-semibold">
                Team roster{" "}
                <span className="text-red">
                  *<span className="sr-only"> required to publish</span>
                </span>
              </p>
              {value.teamMembers.map((member, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-8 sm:grid-cols-[minmax(0,200px)_minmax(0,1fr)_auto]"
                >
                  <Field
                    name={`teamMembers.${index}.role`}
                    label={`Role ${index + 1}`}
                    hideLabel
                    error={errors[`teamMembers.${index}.role`]}
                  >
                    <input
                      id={fieldId(`teamMembers.${index}.role`)}
                      className={control}
                      value={member.role}
                      maxLength={100}
                      placeholder="Project Lead, Designer, Developer…"
                      onChange={(event) =>
                        update(
                          "teamMembers",
                          value.teamMembers.map((row, i) =>
                            i === index
                              ? { ...row, role: event.target.value }
                              : row
                          )
                        )
                      }
                    />
                  </Field>
                  <Field
                    name={`teamMembers.${index}.userId`}
                    label={`Team member ${index + 1}`}
                    hideLabel
                    error={errors[`teamMembers.${index}.userId`]}
                  >
                    <MemberPicker
                      id={fieldId(`teamMembers.${index}.userId`)}
                      value={member.userId}
                      options={memberOptions}
                      error={errors[`teamMembers.${index}.userId`]}
                      onSelect={(person) => {
                        setMemberOptions((previous) =>
                          previous.some((option) => option.id === person.id)
                            ? previous
                            : [...previous, person]
                        );
                        update(
                          "teamMembers",
                          value.teamMembers.map((row, i) =>
                            i === index
                              ? {
                                  ...row,
                                  userId: person.id,
                                  memberId: person.memberId,
                                  role: row.role || person.role,
                                }
                              : row
                          )
                        );
                      }}
                    />
                  </Field>
                  <button
                    type="button"
                    className={`${iconButton} col-start-2 row-start-1 sm:col-start-auto sm:row-start-auto`}
                    aria-label={`Remove team member ${index + 1}`}
                    onClick={() =>
                      update(
                        "teamMembers",
                        value.teamMembers.filter((_, i) => i !== index)
                      )
                    }
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              ))}
              {errors.teamMembers && (
                <p className="text-red text-[13px]">{errors.teamMembers}</p>
              )}
              <button
                type="button"
                className={addRowButton}
                disabled={value.teamMembers.length >= 100}
                onClick={() =>
                  update("teamMembers", [
                    ...value.teamMembers,
                    { userId: "", role: "" },
                  ])
                }
              >
                <Plus size={15} aria-hidden="true" />
                Add Team Member
              </button>
            </div>
          </Section>
          <Section
            errors={errors}
            id="project-section-4"
            title="Solution"
            description="The solution everyone's work led to."
          >
            <Field
              name="solutionDescription"
              label="Explain your solution and its impact"
              required={required.includes("solutionDescription")}
              error={errors.solutionDescription}
            >
              <textarea
                {...inputProps("solutionDescription")}
                rows={6}
                maxLength={20000}
                value={value.solutionDescription || ""}
                onChange={(event) =>
                  update("solutionDescription", event.target.value)
                }
              />
            </Field>
            <Field
              name="demoMedia"
              label="Photos and videos"
              error={errors.demoMedia}
            >
              <DropZone
                id={fieldId("demoMedia")}
                label="PNG, JPEG, WebP, GIF, MP4 or WebM. Up to 20 MB each, 50 per project."
                accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm"
                multiple
                onFiles={(files) => void upload(files)}
              />
            </Field>
            <ul className="grid grid-cols-1 gap-12 sm:grid-cols-2">
              {value.demoMedia.map((url, index) => (
                <li
                  key={`${url}-${index}`}
                  className="border-x-line bg-x-card flex flex-wrap items-center gap-12 rounded-[7px] border p-12"
                >
                  {/\.(mp4|webm)(?:\?|$)/i.test(url) ? (
                    <video
                      src={url}
                      controls
                      preload="metadata"
                      aria-label={`Project video ${index + 1}`}
                      className="bg-x-panel h-100 w-160 object-contain"
                    />
                  ) : (
                    <MediaPreview src={url} index={index} />
                  )}
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open media ${index + 1} full size`}
                    className="text-x-navy text-[13px] hover:underline"
                  >
                    Open full size
                  </a>
                  <button
                    type="button"
                    className={`${iconButton} ml-auto`}
                    onClick={() =>
                      update(
                        "demoMedia",
                        value.demoMedia.filter((_, i) => i !== index)
                      )
                    }
                    aria-label={`Remove media ${index + 1}`}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </Section>
          <Section
            errors={errors}
            id="project-section-5"
            title="Resource Links"
            description="Where the project lives: Slack channels, repos, design files, deployed URLs."
          >
            <div id={fieldId("resourceLinks")} className="space-y-12">
              <p className="text-x-ink text-[13px] font-semibold">
                Project resources
                {required.includes("resourceLinks") && (
                  <span className="text-red">
                    {" "}
                    *<span className="sr-only"> required to publish</span>
                  </span>
                )}
              </p>
              {value.resourceLinks.map((link, index) => (
                <div
                  key={index}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-8 sm:grid-cols-[minmax(0,200px)_minmax(0,1fr)_auto]"
                >
                  <Field
                    name={`resourceLinks.${index}.type`}
                    label={`Link type ${index + 1}`}
                    hideLabel
                  >
                    <select
                      id={fieldId(`resourceLinks.${index}.type`)}
                      className={control}
                      value={link.type}
                      onChange={(event) =>
                        update(
                          "resourceLinks",
                          value.resourceLinks.map((row, i) =>
                            i === index
                              ? {
                                  ...row,
                                  type: event.target.value as typeof link.type,
                                }
                              : row
                          )
                        )
                      }
                    >
                      {["Slack", "GitHub", "GoogleDrive", "Other"].map(
                        (type) => (
                          <option key={type} value={type}>
                            {type === "GoogleDrive" ? "Google Drive" : type}
                          </option>
                        )
                      )}
                    </select>
                  </Field>
                  <Field
                    name={`resourceLinks.${index}.url`}
                    label={`URL ${index + 1}`}
                    hideLabel
                    error={errors[`resourceLinks.${index}.url`]}
                  >
                    <input
                      id={fieldId(`resourceLinks.${index}.url`)}
                      className={control}
                      type="url"
                      inputMode="url"
                      value={link.url}
                      aria-invalid={Boolean(
                        errors[`resourceLinks.${index}.url`]
                      )}
                      placeholder="https://…"
                      maxLength={2000}
                      onChange={(event) =>
                        update(
                          "resourceLinks",
                          value.resourceLinks.map((row, i) =>
                            i === index
                              ? { ...row, url: event.target.value }
                              : row
                          )
                        )
                      }
                    />
                  </Field>
                  <button
                    type="button"
                    className={`${iconButton} col-start-2 row-start-1 sm:col-start-auto sm:row-start-auto`}
                    aria-label={`Remove resource link ${index + 1}`}
                    onClick={() =>
                      update(
                        "resourceLinks",
                        value.resourceLinks.filter((_, i) => i !== index)
                      )
                    }
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              ))}
              {errors.resourceLinks && (
                <p className="text-red text-[13px]">{errors.resourceLinks}</p>
              )}
              <button
                type="button"
                className={addRowButton}
                disabled={value.resourceLinks.length >= 100}
                onClick={() =>
                  update("resourceLinks", [
                    ...value.resourceLinks,
                    { type: "GitHub", url: "" },
                  ])
                }
              >
                <Plus size={15} aria-hidden="true" />
                Add Link
              </button>
            </div>
          </Section>
        </fieldset>
        <footer className="border-x-line bg-x-card/95 sticky bottom-0 z-20 -mx-24 flex flex-wrap items-center justify-between gap-12 border-t px-24 py-14 backdrop-blur md:-mx-68 md:px-68">
          <p className="text-x-ink/75 text-[13px]">
            {draft.status || (isDraft ? "Unpublished draft" : "Published")}
          </p>
          <div className="flex flex-wrap items-center gap-8">
            {canDelete && projectId && (
              <DeleteProject
                id={projectId}
                name={value.name}
                disabled={busy || draft.blocked || accessLost}
                beforeDelete={draft.waitForSaves}
                onOpenChange={(open) => {
                  if (open) draft.suspend();
                  else draft.resume();
                  setDeleteOpen(open);
                }}
              />
            )}
            <Link
              href={cancelHref}
              onClick={(event) => void leave(event, cancelHref)}
              className="btn btn-x h-41 px-16"
            >
              Cancel
            </Link>
            <Button
              type="submit"
              variant="x-outline"
              className="h-41 px-16"
              disabled={locked}
            >
              Save Draft
            </Button>
            <Button
              type="button"
              variant="brand"
              className="h-41 px-16"
              disabled={locked}
              onClick={() => void save(true)}
            >
              Publish Changes
            </Button>
          </div>
        </footer>
      </form>
    </ExchangePage>
  );
}
function MediaPreview({ src, index }: { src: string; index: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="text-x-ink/70">Preview unavailable</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={index < 0 ? "Partner logo" : `Project photo ${index + 1}`}
      loading="lazy"
      className="bg-x-panel h-100 w-160 object-contain"
      onError={() => setFailed(true)}
    />
  );
}
