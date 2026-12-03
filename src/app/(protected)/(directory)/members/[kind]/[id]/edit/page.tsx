import { notFound } from "next/navigation";
import {
  ProfileForm,
  type ProfileFormValues,
} from "@/components/directory/ProfileForm";
import {
  loadProfilePage,
  parseProfileKind,
} from "@/lib/directory/profile-page";

export default async function EditProfilePage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  const { kind: rawKind, id } = await params;
  const kind = parseProfileKind(rawKind);
  if (!kind) notFound();
  const page = await loadProfilePage(kind, id);
  // Not visible, or visible but not yours (and you're not an admin): 404, so
  // the page doesn't confirm that someone else's profile exists.
  if (!page || !page.canEdit) notFound();
  const { profile } = page;
  const initial: ProfileFormValues = {
    displayName: profile.displayName ?? "",
    position: profile.position ?? "",
    graduationYear: profile.graduationYear?.toString() ?? "",
    major: profile.major ?? "",
    location: profile.location ?? "",
    contactEmail: profile.contactEmail ?? "",
    linkedInUrl: profile.linkedInUrl ?? "",
    githubUrl: profile.githubUrl ?? "",
    websiteUrl: profile.websiteUrl ?? "",
    instagramUrl: profile.instagramUrl ?? "",
    bio: profile.bio ?? "",
    skills: profile.skills,
    interests: profile.interests,
  };
  return (
    <ProfileForm
      mode="edit"
      kind={kind}
      profileId={profile.id}
      initial={initial}
      editingOther={!page.isOwner}
    />
  );
}
