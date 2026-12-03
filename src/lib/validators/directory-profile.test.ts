import { describe, expect, it } from "vitest";
import {
  directoryProfileFieldsSchema,
  graduationYearSchema,
  normalizeTagList,
  ownerEditableProfileFieldsSchema,
  safeHttpUrlSchema,
} from "./directory-profile";

describe("directory profile validators", () => {
  it("allows incomplete profiles (all fields optional)", () => {
    expect(directoryProfileFieldsSchema.parse({})).toEqual({});
  });

  it("accepts shared contact fields including alumni Instagram", () => {
    const parsed = directoryProfileFieldsSchema.parse({
      displayName: "Alex Alumni",
      contactEmail: "alex@example.com",
      linkedInUrl: "https://linkedin.com/in/alex",
      githubUrl: "https://github.com/alex",
      websiteUrl: "https://alex.example",
      instagramUrl: "https://instagram.com/alex",
      graduationYear: 2024,
      major: "Computer Science",
      location: "Ithaca, NY",
      skills: ["TypeScript", "typescript", "  React  ", ""],
      interests: ["Civic tech"],
      bio: "Building for nonprofits.",
      position: "DEVELOPER",
      directoryOptIn: true,
    });
    expect(parsed.instagramUrl).toBe("https://instagram.com/alex");
    expect(parsed.skills).toEqual(["TypeScript", "React"]);
  });

  it("rejects out-of-range graduation years and empty strings", () => {
    expect(() => graduationYearSchema.parse(1800)).toThrow();
    expect(() => graduationYearSchema.parse(2100)).toThrow();
    expect(() =>
      directoryProfileFieldsSchema.parse({ displayName: "   " })
    ).toThrow();
  });

  it("rejects unsafe URL schemes", () => {
    expect(() => safeHttpUrlSchema.parse("javascript:alert(1)")).toThrow();
    expect(() => safeHttpUrlSchema.parse("data:text/html,hi")).toThrow();
    expect(() => safeHttpUrlSchema.parse("ftp://example.com")).toThrow();
    expect(safeHttpUrlSchema.parse("https://example.com/x")).toBe(
      "https://example.com/x"
    );
  });

  it("dedupes skills/interests case-insensitively", () => {
    expect(normalizeTagList(["Go", "go", " GO ", "", "Rust"])).toEqual([
      "Go",
      "Rust",
    ]);
  });
});

describe("owner-editable profile fields", () => {
  it("accepts the ordinary profile fields an owner may set", () => {
    const parsed = ownerEditableProfileFieldsSchema.parse({
      displayName: "Alex Member",
      contactEmail: "alex@example.com",
      linkedInUrl: "https://linkedin.com/in/alex",
      graduationYear: 2027,
      major: "Information Science",
      location: "Ithaca, NY",
      skills: ["TypeScript"],
      interests: ["Civic tech"],
      bio: "Building for nonprofits.",
      position: "DEVELOPER",
    });
    expect(parsed.displayName).toBe("Alex Member");
    expect(parsed.position).toBe("DEVELOPER");
  });

  it("stays optional-only, so a partial edit is valid", () => {
    expect(ownerEditableProfileFieldsSchema.parse({})).toEqual({});
  });

  it("rejects moderation and ownership fields instead of stripping them", () => {
    // Zod's default is to drop unknown keys silently. These must throw: a
    // request carrying them is an escalation attempt, not a typo.
    for (const escalation of [
      { userId: "user_someone_else" },
      { approvalStatus: "APPROVED" },
      { adminHidden: false },
      { id: "member_1" },
    ]) {
      expect(() =>
        ownerEditableProfileFieldsSchema.parse(escalation)
      ).toThrow();
    }
  });

  it("rejects directoryOptIn — consent only moves through setOwnDirectoryOptIn", () => {
    expect(() =>
      ownerEditableProfileFieldsSchema.parse({ directoryOptIn: true })
    ).toThrow();
    // Still accepted on the admin-facing schema, which createManualProfile uses.
    expect(
      directoryProfileFieldsSchema.parse({ directoryOptIn: true })
    ).toEqual({ directoryOptIn: true });
  });

  it("rejects chapterId — chapter affiliation is assigned, not self-served", () => {
    expect(() =>
      ownerEditableProfileFieldsSchema.parse({
        chapterId: "clz0000000000000000000000",
      })
    ).toThrow();
  });

  it("keeps the shared field rules, so URL and length checks still apply", () => {
    expect(() =>
      ownerEditableProfileFieldsSchema.parse({
        linkedInUrl: "javascript:alert(1)",
      })
    ).toThrow();
    expect(() =>
      ownerEditableProfileFieldsSchema.parse({ displayName: "   " })
    ).toThrow();
    expect(() =>
      ownerEditableProfileFieldsSchema.parse({ graduationYear: 1800 })
    ).toThrow();
  });

  it("lets an owner clear optional fields with null or an empty string", () => {
    expect(
      ownerEditableProfileFieldsSchema.parse({
        linkedInUrl: null,
        contactEmail: "",
        location: "   ",
        graduationYear: null,
        position: null,
        skills: [],
      })
    ).toEqual({
      linkedInUrl: null,
      contactEmail: null,
      location: null,
      graduationYear: null,
      position: null,
      skills: [],
    });
  });

  it("still requires a display name, and still validates non-empty values", () => {
    expect(() =>
      ownerEditableProfileFieldsSchema.parse({ displayName: null })
    ).toThrow();
    expect(() =>
      ownerEditableProfileFieldsSchema.parse({ linkedInUrl: "ftp://x.org" })
    ).toThrow();
    expect(() =>
      ownerEditableProfileFieldsSchema.parse({ contactEmail: "not-an-email" })
    ).toThrow();
  });

  it("tracks the admin schema, minus exactly the two removed keys", () => {
    // Guards the derivation: a field added to directoryProfileFieldsSchema
    // should reach owners too unless someone removes it on purpose.
    const admin = Object.keys(directoryProfileFieldsSchema.shape).sort();
    const owner = Object.keys(ownerEditableProfileFieldsSchema.shape).sort();
    expect(admin.filter((k) => !owner.includes(k))).toEqual([
      "chapterId",
      "directoryOptIn",
    ]);
    expect(owner.filter((k) => !admin.includes(k))).toEqual([]);
  });
});
