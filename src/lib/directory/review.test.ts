import { describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { countProfilesByStatus, listProfilesForReview } from "./workflows";

const ADMIN = { userId: "admin", role: "NATIONAL_ADMIN" as const };
const LEAD = { userId: "lead", role: "CHAPTER_LEAD" as const };

function fakeDb() {
  const member = {
    findMany: vi.fn().mockResolvedValue([
      {
        id: "m1",
        displayName: "Older",
        userId: "u1",
        createdAt: new Date("2026-01-01"),
      },
      {
        id: "m2",
        displayName: "Unclaimed",
        userId: null,
        createdAt: new Date("2026-03-01"),
      },
    ]),
    groupBy: vi.fn().mockResolvedValue([
      { approvalStatus: "PENDING", _count: 2 },
      { approvalStatus: "APPROVED", _count: 5 },
    ]),
  };
  const alumni = {
    findMany: vi
      .fn()
      .mockResolvedValue([
        {
          id: "a1",
          displayName: "Newest",
          userId: "u2",
          createdAt: new Date("2026-06-01"),
        },
      ]),
    groupBy: vi.fn().mockResolvedValue([
      { approvalStatus: "APPROVED", _count: 3 },
      { approvalStatus: "REJECTED", _count: 1 },
    ]),
  };
  return { db: { member, alumni } as unknown as PrismaClient, member, alumni };
}

describe("listProfilesForReview", () => {
  it("refuses anyone who isn't a directory admin", async () => {
    const { db, member } = fakeDb();
    await expect(listProfilesForReview(db, LEAD, "PENDING")).rejects.toThrow(
      "Forbidden"
    );
    expect(member.findMany).not.toHaveBeenCalled();
  });

  it("merges members and alumni newest first and hides userId", async () => {
    const { db } = fakeDb();
    const rows = await listProfilesForReview(db, ADMIN, "ALL");
    expect(rows.map((r) => [r.id, r.kind, r.claimed])).toEqual([
      ["a1", "alumni", true],
      ["m2", "member", false],
      ["m1", "member", true],
    ]);
    expect(rows.every((r) => !("userId" in r))).toBe(true);
  });

  it("filters by status, and ALL means no filter", async () => {
    const { db, member, alumni } = fakeDb();
    await listProfilesForReview(db, ADMIN, "PENDING");
    expect(member.findMany.mock.calls[0][0].where).toEqual({
      approvalStatus: "PENDING",
    });
    expect(alumni.findMany.mock.calls[0][0].where).toEqual({
      approvalStatus: "PENDING",
    });
    await listProfilesForReview(db, ADMIN, "ALL");
    expect(member.findMany.mock.calls[1][0].where).toEqual({});
  });
});

describe("countProfilesByStatus", () => {
  it("adds member and alumni counts per status", async () => {
    const { db } = fakeDb();
    await expect(countProfilesByStatus(db, ADMIN)).resolves.toEqual({
      PENDING: 2,
      APPROVED: 8,
      REJECTED: 1,
    });
  });

  it("refuses non-admins", async () => {
    const { db } = fakeDb();
    await expect(countProfilesByStatus(db, LEAD)).rejects.toThrow("Forbidden");
  });
});
