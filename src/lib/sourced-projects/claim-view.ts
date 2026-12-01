import { canActForChapter } from "@/lib/auth/roles";
import type { Viewer } from "@/lib/sourced-projects/contact-gating";
import type { ListingDetail } from "@/lib/sourced-projects/listings-api";

// What the claim panel on a listing's page offers this viewer. Mirrors the
// rules in claims.ts so the page only shows actions the API will accept.
export type ClaimPanelMode =
  // A lead of another chapter, and the listing is available.
  | "request"
  // The sourcing chapter (or an admin) with a pending claim to answer.
  | "review"
  // The claiming chapter while its request is pending.
  | "requested"
  // The claiming chapter once approved.
  | "claimed-by-you"
  // The sourcing chapter (or an admin) once a claim is approved.
  | "claimed-from-you"
  // The sourcing chapter (or an admin) while nobody has claimed it yet.
  | "unclaimed"
  // Everyone else: a read-only status line.
  | "info";

export function claimPanelMode(
  viewer: Viewer,
  listing: Pick<ListingDetail, "status" | "sourcingChapter" | "activeClaim">
): ClaimPanelMode {
  const claim = listing.activeClaim;
  const isSourcer = canActForChapter(viewer, listing.sourcingChapter.id);

  if (claim) {
    // Checked first: an admin counts as both sides, and answering the request
    // is what the sourcing side needs to do.
    if (isSourcer) {
      return claim.status === "PENDING" ? "review" : "claimed-from-you";
    }
    if (viewer.chapterId === claim.claimingChapter.id) {
      if (viewer.role !== "CHAPTER_LEAD") return "info";
      return claim.status === "PENDING" ? "requested" : "claimed-by-you";
    }
    return "info";
  }

  if (isSourcer && listing.status === "AVAILABLE") return "unclaimed";

  const canRequest =
    viewer.role === "CHAPTER_LEAD" &&
    viewer.chapterId !== null &&
    viewer.chapterId !== listing.sourcingChapter.id &&
    listing.status === "AVAILABLE";
  return canRequest ? "request" : "info";
}
