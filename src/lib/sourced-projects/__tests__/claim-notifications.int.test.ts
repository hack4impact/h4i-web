// Runs against the seeded dev database (`pnpm db:seed`).
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import type { ClaimRequestedEvent } from "@/lib/sourced-projects/claim-events";
import {
  claimRequestedEmail,
  emailText,
  notifySourcingChapter,
  type Email,
} from "@/lib/sourced-projects/claim-notifications";
import { requestClaim } from "@/lib/sourced-projects/claims";
import { LEAD } from "@/lib/graphql/__tests__/helpers";

const UIUC_LEAD = {
  id: "seed-user-lead-uiuc",
  role: "CHAPTER_LEAD" as const,
  chapterId: "chapter-uiuc",
};

const createdListingIds: string[] = [];

afterAll(async () => {
  await db.projectClaim.deleteMany({
    where: { sourcedProjectId: { in: createdListingIds } },
  });
  await db.sourcedProject.deleteMany({
    where: { id: { in: createdListingIds } },
  });
});

async function claimedListing(
  message: string | null,
  sourcingChapterId = LEAD.chapterId!
) {
  const listing = await db.sourcedProject.create({
    data: {
      title: "Notification test listing",
      description: "Created by claim-notifications.int.test.ts",
      scope: "Test",
      causeArea: "OTHER",
      handoffNotes: "Test",
      sourcingChapterId,
      sourcedById: sourcingChapterId === LEAD.chapterId ? LEAD.id : null,
      clientOrgName: "Test Org",
      clientContactName: "Test Contact",
      clientContactEmail: "test@example.org",
    },
  });
  createdListingIds.push(listing.id);
  const claim = await requestClaim(UIUC_LEAD, listing.id, message);
  const event: ClaimRequestedEvent = {
    claimId: claim.id,
    listingId: listing.id,
    listingTitle: listing.title,
    sourcingChapterId,
    claimingChapterId: UIUC_LEAD.chapterId,
    requestedById: UIUC_LEAD.id,
  };
  return event;
}

describe("notifySourcingChapter", () => {
  it("emails each lead of the sourcing chapter, and only them", async () => {
    const event = await claimedListing("We'd love to take this on.");
    const sent: Email[] = [];
    const count = await notifySourcingChapter(event, async (email) => {
      sent.push(email);
    });

    const leads = await db.user.findMany({
      where: { chapterId: LEAD.chapterId, role: "CHAPTER_LEAD" },
      select: { email: true },
    });
    expect(count).toBe(leads.length);
    expect(sent.map((email) => email.to).sort()).toEqual(
      leads.map((lead) => lead.email).sort()
    );
    expect(sent[0].subject).toContain("Notification test listing");
    expect(sent[0].body).toContain("We&#39;d love to take this on.");
    expect(sent[0].body).toContain("/exchange/claims");
  });

  it("falls back to National Admins when the chapter has no lead", async () => {
    // Cal Poly is seeded without a chapter lead.
    const noLead = "chapter-calpoly";
    expect(
      await db.user.count({
        where: { chapterId: noLead, role: "CHAPTER_LEAD" },
      })
    ).toBe(0);
    const event = await claimedListing(null, noLead);
    const sent: Email[] = [];
    await notifySourcingChapter(event, async (email) => {
      sent.push(email);
    });

    const admins = await db.user.findMany({
      where: { role: "NATIONAL_ADMIN" },
      select: { email: true },
    });
    expect(admins.length).toBeGreaterThan(0);
    expect(sent.map((email) => email.to).sort()).toEqual(
      admins.map((admin) => admin.email).sort()
    );
  });

  it("keeps going when a send fails", async () => {
    const event = await claimedListing(null);
    await expect(
      notifySourcingChapter(event, async () => {
        throw new Error("mail down");
      })
    ).resolves.toBeGreaterThan(0);
  });
});

describe("claimRequestedEmail", () => {
  it("escapes the listing title, chapter name, and message", () => {
    const email = claimRequestedEmail(
      {
        claimId: "c",
        listingId: "l",
        listingTitle: "<script>x</script>",
        sourcingChapterId: "s",
        claimingChapterId: "k",
        requestedById: "u",
      },
      "A & B",
      '<img src=x onerror="y">',
      "https://ima.example"
    );
    expect(email.body).not.toContain("<script>");
    expect(email.body).not.toContain("<img");
    expect(email.body).toContain("&lt;script&gt;");
    expect(email.body).toContain("A &amp; B");
    expect(email.body).toContain('href="https://ima.example/exchange/claims"');
  });
});

describe("emailText", () => {
  it("keeps link targets and decodes entities for the dev console", () => {
    expect(
      emailText(
        '<p>A &amp; B said &#39;hi&#39;.</p> <a href="https://x.org/exchange/claims">Review</a>'
      )
    ).toBe("A & B said 'hi'. Review (https://x.org/exchange/claims)");
  });
});
