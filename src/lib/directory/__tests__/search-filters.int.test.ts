// Runs against the local database (`pnpm test:int`). Creates its own rows and
// removes them in afterAll, so it does not depend on seed contents and does not
// disturb them.
//
// These are integration tests on purpose. The four filters added here are SQL
// semantics — ILIKE substring, lower() equality, one ANDed EXISTS per tag — and
// a unit test could only assert the shape of a query string, which proves
// nothing about what Postgres returns.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { searchDirectoryProfiles } from "@/lib/directory/search";
import { parseDirectorySearchParams } from "@/lib/validators/directory-search";

const TAG = `filterint${Date.now()}`;

type Ids = { chapterId: string; userIds: string[]; memberIds: string[] };
const ids: Ids = { chapterId: "", userIds: [], memberIds: [] };

/** Visible: claimed, approved, opted in, not hidden. */
async function makeMember(input: {
  displayName: string;
  major?: string;
  location?: string;
  skills?: string[];
  interests?: string[];
}) {
  const user = await db.user.create({
    data: { email: `${TAG}-${input.displayName}@example.com`, role: "MEMBER" },
  });
  ids.userIds.push(user.id);

  const member = await db.member.create({
    data: {
      userId: user.id,
      chapterId: ids.chapterId,
      displayName: input.displayName,
      bio: TAG,
      major: input.major,
      location: input.location,
      skills: input.skills ?? [],
      interests: input.interests ?? [],
      approvalStatus: "APPROVED",
      directoryOptIn: true,
      adminHidden: false,
    },
  });
  ids.memberIds.push(member.id);
  return member;
}

/** Every query is scoped by bio = TAG so only this file's rows can match. */
async function search(params: Record<string, string | string[]>) {
  const result = await searchDirectoryProfiles(
    db,
    parseDirectorySearchParams({ q: TAG, kind: "member", ...params })
  );
  return result.items.map((hit) => hit.displayName).sort();
}

beforeAll(async () => {
  const chapter = await db.chapter.create({ data: { name: `${TAG} Chapter` } });
  ids.chapterId = chapter.id;

  await makeMember({
    displayName: "Ada",
    major: "Information Science",
    location: "Ithaca, NY",
    skills: ["React", "Go"],
    interests: ["Civic tech"],
  });
  await makeMember({
    displayName: "Grace",
    major: "Computer Science",
    location: "Ithaca, NY",
    skills: ["react"],
    interests: ["Education"],
  });
  await makeMember({
    displayName: "Linus",
    major: "Information Science",
    location: "Boston, MA",
    skills: ["Google Cloud"],
    interests: [],
  });
});

afterAll(async () => {
  await db.member.deleteMany({ where: { id: { in: ids.memberIds } } });
  await db.user.deleteMany({ where: { id: { in: ids.userIds } } });
  if (ids.chapterId) {
    await db.chapter.deleteMany({ where: { id: ids.chapterId } });
  }
  await db.$disconnect();
});

describe("major and location filters", () => {
  it("match a case-insensitive substring, not the whole field", async () => {
    expect(await search({ major: "information" })).toEqual(["Ada", "Linus"]);
    expect(await search({ major: "SCIENCE" })).toEqual([
      "Ada",
      "Grace",
      "Linus",
    ]);
  });

  it("filter by location independently", async () => {
    expect(await search({ location: "ithaca" })).toEqual(["Ada", "Grace"]);
  });

  it("combine with each other", async () => {
    expect(await search({ major: "information", location: "ithaca" })).toEqual([
      "Ada",
    ]);
  });

  it("treat ILIKE wildcards in user input as literal characters", async () => {
    // "%" must not behave as "match anything" — escapeIlikePattern handles it.
    expect(await search({ major: "%" })).toEqual([]);
    expect(await search({ location: "_thaca" })).toEqual([]);
  });
});

describe("skills and interests filters", () => {
  it("match a whole tag, case-insensitively", async () => {
    expect(await search({ skills: "react" })).toEqual(["Ada", "Grace"]);
    expect(await search({ skills: "REACT" })).toEqual(["Ada", "Grace"]);
  });

  it("do not match a tag by substring", async () => {
    // Linus has "Google Cloud". A substring match would wrongly return him.
    expect(await search({ skills: "Go" })).toEqual(["Ada"]);
  });

  it("AND repeated values rather than OR-ing them", async () => {
    expect(await search({ skills: ["React", "Go"] })).toEqual(["Ada"]);
    expect(await search({ skills: ["React", "Rust"] })).toEqual([]);
  });

  it("accept the comma-separated spelling a GET form submits", async () => {
    expect(await search({ skills: "React,Go" })).toEqual(["Ada"]);
  });

  it("filter interests the same way", async () => {
    expect(await search({ interests: "civic tech" })).toEqual(["Ada"]);
  });

  it("combine tag filters with text filters", async () => {
    expect(await search({ skills: "react", location: "ithaca" })).toEqual([
      "Ada",
      "Grace",
    ]);
    expect(await search({ skills: "react", major: "information" })).toEqual([
      "Ada",
    ]);
  });
});

describe("visibility still wins", () => {
  it("never returns an opted-out profile, whatever the filters say", async () => {
    const hidden = await makeMember({
      displayName: "Hidden",
      major: "Information Science",
      skills: ["React"],
    });
    await db.member.update({
      where: { id: hidden.id },
      data: { directoryOptIn: false },
    });

    // Hidden matches both filters on content; it is absent purely because it
    // is opted out. Grace is present on the skills query because tag matching
    // is case-insensitive and hers is stored lowercase.
    const byMajor = await search({ major: "information" });
    expect(byMajor).toEqual(["Ada", "Linus"]);
    expect(byMajor).not.toContain("Hidden");

    const bySkill = await search({ skills: "React" });
    expect(bySkill).toEqual(["Ada", "Grace"]);
    expect(bySkill).not.toContain("Hidden");
  });
});
