"use server";

import { db } from "@/lib/db";
import { requireDirectoryViewer } from "@/lib/directory/viewer";
import {
  createOwnProfile,
  updateProfileFields,
  type ProfileKind,
} from "@/lib/directory/workflows";
import type { OwnerEditableProfileFields } from "@/lib/validators/directory-profile";

/**
 * Directory profile WRITES, owner-facing.
 *
 * Reads live in members.ts / alumni.ts, which are reads-only by design;
 * moderation (approve, reject, manual create, claim tokens, roles) lives in
 * directory-admin.ts. This file is the third surface: a volunteer acting on
 * their own record.
 *
 * Every export resolves the session itself through requireDirectoryViewer. The
 * (protected) layout gates PAGES; a server action is a POST endpoint callable
 * without ever rendering the page it lives on.
 *
 * Neither export decides authorization or validates a field. Who may write is
 * canEditDirectoryProfile; what may be written is
 * ownerEditableProfileFieldsSchema. Both are applied inside the workflow, so
 * they hold for the verification script and any future caller too — not just
 * for requests that happen to arrive through these two functions.
 */

/**
 * Create the signed-in user's own profile. Lands PENDING and opted out; it
 * becomes visible only after an admin approves it and the owner consents via
 * consentToDirectoryProfile.
 */
export async function createMyDirectoryProfile(
  kind: ProfileKind,
  fields: OwnerEditableProfileFields
) {
  const actor = await requireDirectoryViewer();
  return createOwnProfile(db, actor, kind, fields);
}

/**
 * Edit profile fields. Owner or directory admin — authorization checked inside
 * the workflow, matching transitionMyOrAdminMemberToAlumni.
 */
export async function updateMyOrAdminDirectoryProfile(
  kind: ProfileKind,
  profileId: string,
  fields: OwnerEditableProfileFields
) {
  const actor = await requireDirectoryViewer();
  return updateProfileFields(db, actor, kind, profileId, fields);
}
