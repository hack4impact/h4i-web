import { ADMIN_ROLES, canActForChapter, hasRole } from "@/lib/auth/roles";
import type { Viewer } from "@/lib/sourced-projects/contact-gating";

// Posting, editing, and withdrawing a listing is limited to leaders of the
// sourcing chapter and admins.
export function canManageListing(
  viewer: Viewer,
  sourcingChapterId: string
): boolean {
  return canActForChapter(viewer, sourcingChapterId);
}

// Leads post for their own chapter; admins pick the chapter.
export function canPostListing(viewer: Viewer): boolean {
  if (hasRole(viewer.role, ADMIN_ROLES)) return true;
  return (
    viewer.chapterId !== null && canActForChapter(viewer, viewer.chapterId)
  );
}
