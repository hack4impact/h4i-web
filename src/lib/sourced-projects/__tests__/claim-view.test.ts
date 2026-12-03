import { describe, expect, it } from "vitest";
import { claimPanelMode } from "@/lib/sourced-projects/claim-view";
import type { Viewer } from "@/lib/sourced-projects/contact-gating";
import type { Claim } from "@/lib/sourced-projects/listings-api";

const BERKELEY_LEAD: Viewer = {
  id: "u1",
  role: "CHAPTER_LEAD",
  chapterId: "berkeley",
};
const UIUC_LEAD: Viewer = { id: "u2", role: "CHAPTER_LEAD", chapterId: "uiuc" };
const GT_LEAD: Viewer = { id: "u3", role: "CHAPTER_LEAD", chapterId: "gt" };
const UIUC_MEMBER: Viewer = { id: "u4", role: "MEMBER", chapterId: "uiuc" };
const UIUC_PROJECT_LEAD: Viewer = {
  id: "u5",
  role: "PROJECT_LEAD",
  chapterId: "uiuc",
};
const ADMIN: Viewer = { id: "u6", role: "NATIONAL_ADMIN", chapterId: null };

const claim = (status: Claim["status"]): Claim => ({
  id: "c1",
  status,
  message: null,
  requestedAt: "2026-11-20T00:00:00.000Z",
  resolvedAt: null,
  claimingChapter: { id: "uiuc", name: "UIUC" },
});

// A Berkeley listing.
const listing = (
  status: "AVAILABLE" | "CLAIM_PENDING" | "CLAIMED" | "COMPLETED",
  activeClaim: Claim | null = null
) => ({
  status,
  activeClaim,
  sourcingChapter: { id: "berkeley", name: "UC Berkeley" },
});

describe("claimPanelMode", () => {
  it("lets a lead of another chapter request an available listing", () => {
    expect(claimPanelMode(UIUC_LEAD, listing("AVAILABLE"))).toBe("request");
  });

  it.each([
    ["a member", UIUC_MEMBER],
    ["a project lead", UIUC_PROJECT_LEAD],
  ])("doesn't offer a request to %s", (_, viewer) => {
    expect(claimPanelMode(viewer, listing("AVAILABLE"))).toBe("info");
  });

  it("tells the sourcing chapter and admins it's waiting for a claim", () => {
    expect(claimPanelMode(BERKELEY_LEAD, listing("AVAILABLE"))).toBe(
      "unclaimed"
    );
    expect(claimPanelMode(ADMIN, listing("AVAILABLE"))).toBe("unclaimed");
  });

  it("doesn't offer a request once the listing is no longer available", () => {
    expect(claimPanelMode(UIUC_LEAD, listing("COMPLETED"))).toBe("info");
  });

  it("asks the sourcing chapter and admins to review a pending claim", () => {
    const pending = listing("CLAIM_PENDING", claim("PENDING"));
    expect(claimPanelMode(BERKELEY_LEAD, pending)).toBe("review");
    expect(claimPanelMode(ADMIN, pending)).toBe("review");
  });

  it("shows the claiming chapter its own pending and approved claims", () => {
    expect(
      claimPanelMode(UIUC_LEAD, listing("CLAIM_PENDING", claim("PENDING")))
    ).toBe("requested");
    expect(
      claimPanelMode(UIUC_LEAD, listing("CLAIMED", claim("APPROVED")))
    ).toBe("claimed-by-you");
  });

  it("shows the sourcing chapter an approved claim", () => {
    expect(
      claimPanelMode(BERKELEY_LEAD, listing("CLAIMED", claim("APPROVED")))
    ).toBe("claimed-from-you");
  });

  it("is read-only for third parties and the claimant's members", () => {
    const pending = listing("CLAIM_PENDING", claim("PENDING"));
    expect(claimPanelMode(GT_LEAD, pending)).toBe("info");
    expect(claimPanelMode(UIUC_MEMBER, pending)).toBe("info");
  });
});
