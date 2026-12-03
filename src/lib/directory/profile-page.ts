import { getMember, getMyMemberProfile } from "@/actions/members";
import { getAlumniProfile, getMyAlumniProfile } from "@/actions/alumni";
import { getViewer } from "@/lib/graphql/handler";
import { isDirectoryAdmin } from "@/lib/auth/roles";

export type ProfileRouteKind = "member" | "alumni";

export function parseProfileKind(value: string): ProfileRouteKind | null {
  return value === "member" || value === "alumni" ? value : null;
}

/**
 * One directory profile for its page, with whether the viewer may edit it.
 * Visibility is decided by getMember / getAlumniProfile (null when the viewer
 * may not see it, so callers 404). Editing is allowed to directory admins and
 * to the profile's owner, matching canEditDirectoryProfile in the workflow.
 */
export async function loadProfilePage(kind: ProfileRouteKind, id: string) {
  const [viewer, profile, mine] = await Promise.all([
    getViewer(),
    kind === "member" ? getMember(id) : getAlumniProfile(id),
    kind === "member" ? getMyMemberProfile() : getMyAlumniProfile(),
  ]);
  if (!viewer || !profile) return null;
  const isOwner = mine?.id === profile.id;
  const isAdmin = isDirectoryAdmin(viewer.role);
  // The owner's own read carries the moderation fields (status, opt-in), so
  // they can see that it's pending and choose to be listed.
  return {
    profile: isOwner && mine ? mine : profile,
    isOwner,
    isAdmin,
    canEdit: isOwner || isAdmin,
  };
}
