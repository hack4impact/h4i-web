"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import {
  createMyDirectoryProfile,
  updateMyOrAdminDirectoryProfile,
} from "@/actions/directory-profile";
import { ExchangePage } from "@/components/exchange/ExchangeShell";
import { Button } from "@/components/ui/Button";
import { POSITION_LABELS } from "@/lib/directory/labels";
import { DIRECTORY_POSITIONS } from "@/lib/directory/role-mappings";
import { ownerEditableProfileFieldsSchema } from "@/lib/validators/directory-profile";

export type ProfileFormValues = {
  displayName: string;
  position: string;
  graduationYear: string;
  major: string;
  location: string;
  contactEmail: string;
  linkedInUrl: string;
  githubUrl: string;
  websiteUrl: string;
  instagramUrl: string;
  bio: string;
  skills: string[];
  interests: string[];
};

type Kind = "member" | "alumni";

const fieldId = (name: string) => `profile-${name}`;
const control =
  "border-x-line bg-x-card focus-visible:outline-focus w-full rounded-[7px] border px-12 py-8 focus-visible:outline-2 aria-invalid:border-(--color-red)";

function Field({
  name,
  label,
  hint,
  error,
  required = false,
  className,
  children,
}: {
  name: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`min-w-0 space-y-6 ${className ?? ""}`}>
      <label
        htmlFor={fieldId(name)}
        className="text-x-ink block text-[13px] font-semibold"
      >
        {label}
        {required && (
          <span className="text-red ml-4" aria-hidden="true">
            *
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

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-20">
      <div>
        <h2 className="text-x-navy text-[24px] leading-[30px] font-[700] tracking-[-0.41px]">
          {title}
        </h2>
        <p className="text-x-ink/75 mt-4 text-[13px]">{description}</p>
      </div>
      {children}
    </section>
  );
}

function TagInput({
  name,
  value,
  onChange,
  tone,
  placeholder,
}: {
  name: string;
  value: string[];
  onChange: (tags: string[]) => void;
  tone: "skill" | "category";
  placeholder: string;
}) {
  const [text, setText] = useState("");
  function commit() {
    const next = [...value];
    for (const tag of text
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean))
      if (!next.some((t) => t.toLowerCase() === tag.toLowerCase()))
        next.push(tag.slice(0, 60));
    onChange(next.slice(0, 30));
    setText("");
  }
  return (
    <div className="border-x-line bg-x-card focus-within:outline-focus flex min-h-36 flex-wrap items-center gap-6 rounded-[7px] border px-6 focus-within:outline-2">
      {value.map((tag) => (
        <button
          key={tag}
          type="button"
          aria-label={`Remove ${tag}`}
          className={`inline-flex h-23 items-center gap-4 rounded-[7px] px-8 text-[12px] font-semibold ${tone === "skill" ? "bg-x-sky text-x-skill-fg" : "bg-x-cat-bg text-x-cat-fg"}`}
          onClick={() => onChange(value.filter((t) => t !== tag))}
        >
          <span aria-hidden="true">×</span>
          {tag}
        </button>
      ))}
      <input
        id={fieldId(name)}
        value={text}
        maxLength={60}
        placeholder={placeholder}
        className="text-x-ink placeholder:text-x-ink/50 min-w-120 flex-1 border-0 bg-transparent px-4 text-[14px] outline-none"
        onChange={(event) => setText(event.target.value)}
        onBlur={() => text.trim() && commit()}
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

// Create or edit a directory profile. Owners edit their own; National Admins
// can edit anyone's (the workflow checks both). Chapter and visibility are not
// here: Nationals assign the chapter, and the owner shows or hides the profile
// from its page.
export function ProfileForm({
  mode,
  kind: initialKind,
  profileId,
  initial,
  editingOther = false,
}: {
  mode: "create" | "edit";
  kind: Kind;
  profileId?: string;
  initial: ProfileFormValues;
  editingOther?: boolean;
}) {
  const router = useRouter();
  const [kind, setKind] = useState<Kind>(initialKind);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set =
    <K extends keyof ProfileFormValues>(key: K) =>
    (value: ProfileFormValues[K]) => {
      setValues((current) => ({ ...current, [key]: value }));
      setErrors((current) => ({ ...current, [key]: "" }));
    };
  const text = (key: keyof ProfileFormValues) => ({
    id: fieldId(key),
    className: control,
    value: values[key] as string,
    "aria-invalid": Boolean(errors[key]) || undefined,
    "aria-describedby": errors[key] ? `${fieldId(key)}-error` : undefined,
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => set(key)(event.target.value as never),
  });
  const backHref =
    mode === "edit" && profileId
      ? `/members/${kind}/${encodeURIComponent(profileId)}`
      : "/members";

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const year = values.graduationYear.trim();
    const raw = {
      displayName: values.displayName,
      position: values.position,
      graduationYear: year === "" ? null : Number(year),
      major: values.major,
      location: values.location,
      contactEmail: values.contactEmail.trim(),
      linkedInUrl: values.linkedInUrl,
      githubUrl: values.githubUrl,
      websiteUrl: values.websiteUrl,
      instagramUrl: values.instagramUrl,
      bio: values.bio,
      skills: values.skills,
      interests: values.interests,
    };
    // Same schema the workflow parses with, so errors show before the trip.
    const parsed = ownerEditableProfileFieldsSchema.safeParse(raw);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !next[key])
          next[key] =
            key === "graduationYear"
              ? "Enter a year like 2026."
              : key.endsWith("Url")
                ? "Enter a full link starting with https://"
                : key === "contactEmail"
                  ? "Enter an email address."
                  : key === "displayName"
                    ? "Your name is required."
                    : issue.message;
      }
      setErrors(next);
      return;
    }
    const fields = parsed.data;
    startTransition(async () => {
      try {
        const saved =
          mode === "edit" && profileId
            ? await updateMyOrAdminDirectoryProfile(
                kind === "member" ? "MEMBER" : "ALUMNI",
                profileId,
                fields
              )
            : await createMyDirectoryProfile(
                kind === "member" ? "MEMBER" : "ALUMNI",
                fields
              );
        router.push(`/members/${kind}/${encodeURIComponent(saved.id)}`);
        router.refresh();
      } catch {
        setFormError(
          mode === "create"
            ? "Couldn't create your profile. You may already have one; open My profile to check."
            : "Couldn't save these changes. Try again."
        );
      }
    });
  }

  return (
    <ExchangePage className="max-w-[1000px] pb-0">
      <form noValidate onSubmit={handleSubmit} className="space-y-40">
        <header className="space-y-20">
          <nav aria-label="Breadcrumb">
            <ol className="text-x-ink flex flex-wrap items-center gap-6 text-[13px]">
              <li>
                <Link href="/members" className="hover:text-x-navy">
                  Member Directory
                </Link>
              </li>
              {mode === "edit" && (
                <>
                  <ChevronRight size={14} aria-hidden="true" />
                  <li>
                    <Link href={backHref} className="hover:text-x-navy">
                      {initial.displayName || "Profile"}
                    </Link>
                  </li>
                </>
              )}
              <ChevronRight size={14} aria-hidden="true" />
              <li aria-current="page" className="text-x-navy font-semibold">
                {mode === "edit" ? "Edit" : "New profile"}
              </li>
            </ol>
          </nav>
          <div>
            <h1 className="font-display text-x-navy text-[40px] leading-[1.1] font-[700] italic md:text-[48px]">
              {mode === "create"
                ? "Create your profile"
                : editingOther
                  ? `Edit ${initial.displayName || "profile"}`
                  : "Edit your profile"}
            </h1>
            <p className="text-x-ink mt-10 max-w-[62ch] text-[14px] leading-[20px]">
              {mode === "create"
                ? "Tell other members who you are and how to reach you. A National Admin reviews new profiles before they appear in the directory."
                : editingOther
                  ? "You're editing someone else's profile as a National Admin. The change is recorded in the audit log."
                  : "Everything here is visible to signed-in members once your profile is in the directory."}
            </p>
          </div>
        </header>

        {formError && (
          <p
            role="alert"
            className="border-red bg-x-card rounded-[7px] border p-14 text-[14px]"
          >
            {formError}
          </p>
        )}

        <fieldset disabled={pending} className="min-w-0 space-y-48">
          {mode === "create" && (
            <Section
              title="Member or alumni"
              description="Alumni profiles can list work history later."
            >
              <div className="bg-x-panel border-x-line grid max-w-[360px] grid-cols-2 gap-4 rounded-[7px] border p-4">
                {(["member", "alumni"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={kind === option}
                    onClick={() => setKind(option)}
                    className={`rounded-[5px] px-12 py-8 text-[13px] ${kind === option ? "bg-x-card text-x-navy font-semibold shadow-[0_1px_3px_rgba(35,51,68,0.15)]" : "text-x-ink/75 hover:text-x-navy"}`}
                  >
                    {option === "member" ? "Current member" : "Alumni"}
                  </button>
                ))}
              </div>
            </Section>
          )}

          <Section
            title="Basics"
            description="How you show up in the directory table and at the top of your profile."
          >
            <div className="grid grid-cols-1 gap-20 sm:grid-cols-2">
              <Field
                name="displayName"
                label="Name"
                required
                error={errors.displayName}
              >
                <input {...text("displayName")} maxLength={200} />
              </Field>
              <Field name="position" label="Role" error={errors.position}>
                <select
                  id={fieldId("position")}
                  className={control}
                  value={values.position}
                  onChange={(event) => set("position")(event.target.value)}
                >
                  <option value="">Not set</option>
                  {DIRECTORY_POSITIONS.map((position) => (
                    <option key={position} value={position}>
                      {POSITION_LABELS[position]}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                name="graduationYear"
                label="Graduation year"
                error={errors.graduationYear}
              >
                <input
                  {...text("graduationYear")}
                  inputMode="numeric"
                  placeholder="2026"
                  maxLength={4}
                />
              </Field>
              <Field name="major" label="Major" error={errors.major}>
                <input
                  {...text("major")}
                  maxLength={120}
                  placeholder="Information Science"
                />
              </Field>
              <Field
                name="location"
                label="Location"
                error={errors.location}
                className="sm:col-span-2"
              >
                <input
                  {...text("location")}
                  maxLength={120}
                  placeholder="Ithaca, NY"
                />
              </Field>
            </div>
          </Section>

          <Section
            title="Contact"
            description="Shown as buttons on your profile. Leave any blank to hide it."
          >
            <div className="grid grid-cols-1 gap-20 sm:grid-cols-2">
              <Field
                name="contactEmail"
                label="Email"
                hint="Your directory email. Your sign-in email stays private."
                error={errors.contactEmail}
              >
                <input
                  {...text("contactEmail")}
                  inputMode="email"
                  maxLength={254}
                />
              </Field>
              <Field
                name="linkedInUrl"
                label="LinkedIn"
                error={errors.linkedInUrl}
              >
                <input
                  {...text("linkedInUrl")}
                  inputMode="url"
                  placeholder="https://linkedin.com/in/…"
                  maxLength={500}
                />
              </Field>
              <Field name="githubUrl" label="GitHub" error={errors.githubUrl}>
                <input
                  {...text("githubUrl")}
                  inputMode="url"
                  placeholder="https://github.com/…"
                  maxLength={500}
                />
              </Field>
              <Field
                name="websiteUrl"
                label="Website"
                error={errors.websiteUrl}
              >
                <input
                  {...text("websiteUrl")}
                  inputMode="url"
                  placeholder="https://…"
                  maxLength={500}
                />
              </Field>
              <Field
                name="instagramUrl"
                label="Instagram"
                error={errors.instagramUrl}
              >
                <input
                  {...text("instagramUrl")}
                  inputMode="url"
                  placeholder="https://instagram.com/…"
                  maxLength={500}
                />
              </Field>
            </div>
          </Section>

          <Section
            title="About"
            description="A short bio, plus skills and interests other members can search for."
          >
            <Field name="bio" label="Bio" error={errors.bio}>
              <textarea {...text("bio")} rows={5} maxLength={2000} />
            </Field>
            <div className="grid grid-cols-1 gap-20 sm:grid-cols-2">
              <Field
                name="skills"
                label="Skills"
                hint="Press Enter after each one."
                error={errors.skills}
              >
                <TagInput
                  name="skills"
                  value={values.skills}
                  onChange={set("skills")}
                  tone="skill"
                  placeholder="Add a skill…"
                />
              </Field>
              <Field
                name="interests"
                label="Interests"
                hint="Causes and topics you care about."
                error={errors.interests}
              >
                <TagInput
                  name="interests"
                  value={values.interests}
                  onChange={set("interests")}
                  tone="category"
                  placeholder="Add an interest…"
                />
              </Field>
            </div>
          </Section>
        </fieldset>

        <footer className="border-x-line bg-x-card/95 sticky bottom-0 z-20 -mx-24 flex flex-wrap items-center justify-end gap-8 border-t px-24 py-14 backdrop-blur md:-mx-68 md:px-68">
          <Link href={backHref} className="btn btn-x h-41 px-16">
            Cancel
          </Link>
          <Button
            type="submit"
            variant="brand"
            className="h-41 px-16"
            disabled={pending}
          >
            {pending
              ? "Saving…"
              : mode === "create"
                ? "Create profile"
                : "Save changes"}
          </Button>
        </footer>
      </form>
    </ExchangePage>
  );
}
