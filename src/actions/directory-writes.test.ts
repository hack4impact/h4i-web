import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  assertSession: vi.fn(),
  member: { create: vi.fn(), update: vi.fn(), findUnique: vi.fn() },
  alumni: { create: vi.fn(), update: vi.fn(), findUnique: vi.fn() },
  adminAuditLog: { create: vi.fn() },
  user: { findUnique: vi.fn() },
}));

// No $transaction on the mock: the workflows fall through to their non-
// transactional branch and run straight against these spies.
vi.mock("@/lib/db", () => ({
  db: {
    member: mocks.member,
    alumni: mocks.alumni,
    adminAuditLog: mocks.adminAuditLog,
    user: mocks.user,
  },
}));

vi.mock("@/lib/auth/guards", () => ({
  assertSession: mocks.assertSession,
}));

import {
  createMyDirectoryProfile,
  updateMyOrAdminDirectoryProfile,
} from "./directory-profile";

type Role = "NATIONAL_ADMIN" | "CHAPTER_LEAD" | "PROJECT_LEAD" | "MEMBER";

const OWNER = "user_owner";

function signedInAs(role: Role, userId = OWNER) {
  mocks.assertSession.mockResolvedValue({ user: { id: userId, role } });
}

/** A stored row as loadProfile selects it. */
function profileOwnedBy(userId: string | null) {
  return {
    id: "member_1",
    userId,
    approvalStatus: "APPROVED" as const,
    directoryOptIn: true,
    adminHidden: false,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.member.create.mockResolvedValue({ id: "member_1" });
  mocks.alumni.create.mockResolvedValue({ id: "alumni_1" });
  mocks.member.update.mockResolvedValue({ id: "member_1" });
  mocks.alumni.update.mockResolvedValue({ id: "alumni_1" });
  mocks.adminAuditLog.create.mockResolvedValue({ id: "audit_1" });
  mocks.user.findUnique.mockResolvedValue({ chapterId: "chapter_home" });
});

describe("authentication", () => {
  it("every directory write goes through the session guard", async () => {
    mocks.assertSession.mockRejectedValue(new Error("Unauthorized"));

    await expect(createMyDirectoryProfile("MEMBER", {})).rejects.toThrow(
      "Unauthorized"
    );
    await expect(
      updateMyOrAdminDirectoryProfile("MEMBER", "member_1", { bio: "hi" })
    ).rejects.toThrow("Unauthorized");

    expect(mocks.member.create).not.toHaveBeenCalled();
    expect(mocks.member.update).not.toHaveBeenCalled();
    expect(mocks.adminAuditLog.create).not.toHaveBeenCalled();
  });
});

describe("createMyDirectoryProfile", () => {
  it("lands PENDING, opted out, not hidden, owned by the session user", async () => {
    signedInAs("MEMBER");
    mocks.member.findUnique.mockResolvedValue(null);

    await createMyDirectoryProfile("MEMBER", { displayName: "Alex" });

    const { data } = mocks.member.create.mock.calls[0][0];
    expect(data.approvalStatus).toBe("PENDING");
    expect(data.directoryOptIn).toBe(false);
    expect(data.adminHidden).toBe(false);
    expect(data.userId).toBe(OWNER);
    expect(data.displayName).toBe("Alex");
  });

  it("starts in the chapter the owner's account belongs to", async () => {
    signedInAs("MEMBER");
    mocks.member.findUnique.mockResolvedValue(null);

    await createMyDirectoryProfile("MEMBER", { displayName: "Alex" });

    expect(mocks.user.findUnique).toHaveBeenCalledWith({
      where: { id: OWNER },
      select: { chapterId: true },
    });
    expect(mocks.member.create.mock.calls[0][0].data.chapterId).toBe(
      "chapter_home"
    );
  });

  it("ignores a caller-supplied role and uses the session user id", async () => {
    // A NATIONAL_ADMIN creating their OWN profile is still just an owner here;
    // createOwnProfile has no admin branch to take.
    signedInAs("NATIONAL_ADMIN", "user_admin");
    mocks.member.findUnique.mockResolvedValue(null);

    await createMyDirectoryProfile("MEMBER", { displayName: "Nat" });

    expect(mocks.member.create.mock.calls[0][0].data.userId).toBe("user_admin");
    expect(mocks.member.create.mock.calls[0][0].data.approvalStatus).toBe(
      "PENDING"
    );
  });

  it("defaults skills and interests to empty arrays, not undefined", async () => {
    signedInAs("MEMBER");
    mocks.member.findUnique.mockResolvedValue(null);

    await createMyDirectoryProfile("MEMBER", { displayName: "Alex" });

    const { data } = mocks.member.create.mock.calls[0][0];
    expect(data.skills).toEqual([]);
    expect(data.interests).toEqual([]);
  });

  it("refuses a second profile of the same kind for one user", async () => {
    signedInAs("MEMBER");
    mocks.member.findUnique.mockResolvedValue({ id: "member_existing" });

    await expect(createMyDirectoryProfile("MEMBER", {})).rejects.toThrow(
      "Actor already owns a Member profile"
    );
    expect(mocks.member.create).not.toHaveBeenCalled();
  });

  it("routes ALUMNI to the alumni table", async () => {
    signedInAs("MEMBER");
    mocks.alumni.findUnique.mockResolvedValue(null);

    await createMyDirectoryProfile("ALUMNI", { displayName: "Alex" });

    expect(mocks.alumni.create).toHaveBeenCalled();
    expect(mocks.member.create).not.toHaveBeenCalled();
  });

  it("rejects an escalation payload before reaching the database", async () => {
    signedInAs("MEMBER");
    mocks.member.findUnique.mockResolvedValue(null);

    for (const escalation of [
      { userId: "user_someone_else" },
      { approvalStatus: "APPROVED" },
      { adminHidden: false },
      { directoryOptIn: true },
      { chapterId: "clz0000000000000000000000" },
    ] as unknown as Parameters<typeof createMyDirectoryProfile>[1][]) {
      await expect(
        createMyDirectoryProfile("MEMBER", escalation)
      ).rejects.toThrow();
    }

    expect(mocks.member.create).not.toHaveBeenCalled();
    expect(mocks.adminAuditLog.create).not.toHaveBeenCalled();
  });

  it("writes a PROFILE_SELF_CREATED audit row", async () => {
    signedInAs("MEMBER");
    mocks.member.findUnique.mockResolvedValue(null);

    await createMyDirectoryProfile("MEMBER", { displayName: "Alex" });

    const { data } = mocks.adminAuditLog.create.mock.calls[0][0];
    expect(data.action).toBe("PROFILE_SELF_CREATED");
    expect(data.actorUserId).toBe(OWNER);
    expect(data.targetKind).toBe("MEMBER");
  });
});

describe("updateMyOrAdminDirectoryProfile", () => {
  it("lets the owner edit their own row and logs PROFILE_SELF_UPDATED", async () => {
    signedInAs("MEMBER");
    mocks.member.findUnique.mockResolvedValue(profileOwnedBy(OWNER));

    await updateMyOrAdminDirectoryProfile("MEMBER", "member_1", {
      bio: "Updated bio.",
    });

    expect(mocks.member.update.mock.calls[0][0].data.bio).toBe("Updated bio.");
    expect(mocks.adminAuditLog.create.mock.calls[0][0].data.action).toBe(
      "PROFILE_SELF_UPDATED"
    );
  });

  it("lets a NATIONAL_ADMIN edit someone else and logs PROFILE_ADMIN_UPDATED", async () => {
    signedInAs("NATIONAL_ADMIN", "user_admin");
    mocks.member.findUnique.mockResolvedValue(profileOwnedBy(OWNER));

    await updateMyOrAdminDirectoryProfile("MEMBER", "member_1", {
      bio: "Fixed by Nationals.",
    });

    expect(mocks.member.update).toHaveBeenCalled();
    expect(mocks.adminAuditLog.create.mock.calls[0][0].data.action).toBe(
      "PROFILE_ADMIN_UPDATED"
    );
  });

  it("blocks another volunteer before touching the database", async () => {
    for (const role of ["MEMBER", "CHAPTER_LEAD", "PROJECT_LEAD"] as const) {
      vi.clearAllMocks();
      signedInAs(role, "user_other");
      mocks.member.findUnique.mockResolvedValue(profileOwnedBy(OWNER));

      await expect(
        updateMyOrAdminDirectoryProfile("MEMBER", "member_1", { bio: "hi" })
      ).rejects.toThrow("Forbidden");
      expect(mocks.member.update).not.toHaveBeenCalled();
      expect(mocks.adminAuditLog.create).not.toHaveBeenCalled();
    }
  });

  it("blocks a non-admin on an unclaimed profile", async () => {
    signedInAs("MEMBER", "user_other");
    mocks.member.findUnique.mockResolvedValue(profileOwnedBy(null));

    await expect(
      updateMyOrAdminDirectoryProfile("MEMBER", "member_1", { bio: "hi" })
    ).rejects.toThrow("Forbidden");
    expect(mocks.member.update).not.toHaveBeenCalled();
  });

  it("reports a missing profile as Not found", async () => {
    signedInAs("MEMBER");
    mocks.member.findUnique.mockResolvedValue(null);

    await expect(
      updateMyOrAdminDirectoryProfile("MEMBER", "nope", { bio: "hi" })
    ).rejects.toThrow("Not found");
  });

  it("never writes ownership, approval, hidden or opt-in state", async () => {
    signedInAs("NATIONAL_ADMIN", "user_admin");
    mocks.member.findUnique.mockResolvedValue(profileOwnedBy(OWNER));

    await updateMyOrAdminDirectoryProfile("MEMBER", "member_1", {
      displayName: "Alex",
      bio: "Updated.",
    });

    const { data } = mocks.member.update.mock.calls[0][0];
    for (const forbidden of [
      "userId",
      "approvalStatus",
      "adminHidden",
      "directoryOptIn",
      "chapterId",
    ]) {
      expect(data).not.toHaveProperty(forbidden);
    }
  });

  it("rejects an escalation payload before reaching the database", async () => {
    signedInAs("MEMBER");
    mocks.member.findUnique.mockResolvedValue(profileOwnedBy(OWNER));

    for (const escalation of [
      { userId: "user_someone_else" },
      { approvalStatus: "APPROVED" },
      { adminHidden: false },
      { directoryOptIn: true },
      { chapterId: "clz0000000000000000000000" },
    ] as unknown as Parameters<typeof updateMyOrAdminDirectoryProfile>[2][]) {
      await expect(
        updateMyOrAdminDirectoryProfile("MEMBER", "member_1", escalation)
      ).rejects.toThrow();
    }

    expect(mocks.member.update).not.toHaveBeenCalled();
    expect(mocks.adminAuditLog.create).not.toHaveBeenCalled();
  });

  it("refuses an empty edit rather than logging a no-op", async () => {
    signedInAs("MEMBER");
    mocks.member.findUnique.mockResolvedValue(profileOwnedBy(OWNER));

    await expect(
      updateMyOrAdminDirectoryProfile("MEMBER", "member_1", {})
    ).rejects.toThrow("No fields to update");
    expect(mocks.adminAuditLog.create).not.toHaveBeenCalled();
  });

  it("records which fields changed, by name only", async () => {
    signedInAs("MEMBER");
    mocks.member.findUnique.mockResolvedValue(profileOwnedBy(OWNER));

    await updateMyOrAdminDirectoryProfile("MEMBER", "member_1", {
      displayName: "Alex",
      bio: "Updated.",
    });

    const { data } = mocks.adminAuditLog.create.mock.calls[0][0];
    expect(data.metadata).toEqual({ fields: ["bio", "displayName"] });
    expect(JSON.stringify(data.metadata)).not.toContain("Alex");
  });
});
