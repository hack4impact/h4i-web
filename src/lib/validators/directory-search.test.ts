import { describe, expect, it } from "vitest";
import {
  DIRECTORY_SEARCH_DEFAULT_PAGE_SIZE,
  DIRECTORY_SEARCH_MAX_PAGE,
  DIRECTORY_SEARCH_MAX_PAGE_SIZE,
  DIRECTORY_SEARCH_MAX_TAGS,
  parseDirectorySearchParams,
  serializeDirectorySearchParams,
} from "./directory-search";

describe("parseDirectorySearchParams", () => {
  it("applies defaults for empty input", () => {
    expect(parseDirectorySearchParams(undefined)).toEqual({
      q: undefined,
      chapterId: undefined,
      position: undefined,
      graduationYear: undefined,
      major: undefined,
      location: undefined,
      skills: undefined,
      interests: undefined,
      kind: "all",
      sort: "name",
      order: "asc",
      page: 1,
      pageSize: DIRECTORY_SEARCH_DEFAULT_PAGE_SIZE,
    });
  });

  it("trims keyword search and drops empty/whitespace-only q", () => {
    expect(parseDirectorySearchParams({ q: "  civic tech  " }).q).toBe(
      "civic tech"
    );
    expect(parseDirectorySearchParams({ q: "   " }).q).toBeUndefined();
    expect(parseDirectorySearchParams({ q: "" }).q).toBeUndefined();
  });

  it("ignores invalid chapter, position, year, sort, and kind values", () => {
    const parsed = parseDirectorySearchParams({
      chapterId: "not-a-cuid",
      position: "ADMIN",
      graduationYear: "1800",
      kind: "staff",
      sort: "email",
      order: "sideways",
    });
    expect(parsed.chapterId).toBeUndefined();
    expect(parsed.position).toBeUndefined();
    expect(parsed.graduationYear).toBeUndefined();
    expect(parsed.kind).toBe("all");
    expect(parsed.sort).toBe("name");
    expect(parsed.order).toBe("asc");
  });

  it("accepts valid filters including organizational roles (not auth roles)", () => {
    const validCuid = "cjld2cjxh0000qzrmn831i7rn";
    const parsed = parseDirectorySearchParams({
      chapterId: validCuid,
      position: "DEVELOPER",
      graduationYear: "2024",
      kind: "alumni",
      sort: "graduationYear",
      order: "desc",
    });
    expect(parsed.chapterId).toBe(validCuid);
    expect(parsed.position).toBe("DEVELOPER");
    expect(parsed.graduationYear).toBe(2024);
    expect(parsed.kind).toBe("alumni");
    expect(parsed.sort).toBe("graduationYear");
    expect(parsed.order).toBe("desc");
    // Auth roles must not be treated as directory positions
    expect(
      parseDirectorySearchParams({ position: "NATIONALS" }).position
    ).toBeUndefined();
    expect(
      parseDirectorySearchParams({ position: "COD" }).position
    ).toBeUndefined();
  });

  it("uses the first value when a SCALAR parameter is repeated", () => {
    expect(
      parseDirectorySearchParams({ kind: ["member", "alumni"] }).kind
    ).toBe("member");
    expect(parseDirectorySearchParams({ q: ["alpha", "beta"] }).q).toBe(
      "alpha"
    );
    // skills / interests are the documented exception — see the list tests.
  });

  it("clamps pagination: invalid → defaults, excessive page/pageSize → max", () => {
    expect(
      parseDirectorySearchParams({ page: "0", pageSize: "-3" })
    ).toMatchObject({
      page: 1,
      pageSize: DIRECTORY_SEARCH_DEFAULT_PAGE_SIZE,
    });
    expect(
      parseDirectorySearchParams({ page: "abc", pageSize: "999" })
    ).toMatchObject({
      page: 1,
      pageSize: DIRECTORY_SEARCH_MAX_PAGE_SIZE,
    });
    expect(
      parseDirectorySearchParams({ page: "3", pageSize: "10" })
    ).toMatchObject({ page: 3, pageSize: 10 });
    expect(
      parseDirectorySearchParams({ page: "999999999999", pageSize: "1e9" })
    ).toMatchObject({
      page: DIRECTORY_SEARCH_MAX_PAGE,
      pageSize: DIRECTORY_SEARCH_DEFAULT_PAGE_SIZE,
    });
  });

  it("reads from URLSearchParams the same way", () => {
    const sp = new URLSearchParams(
      "q=design&position=DESIGNER&page=2&kind=member"
    );
    const parsed = parseDirectorySearchParams(sp);
    expect(parsed.q).toBe("design");
    expect(parsed.position).toBe("DESIGNER");
    expect(parsed.page).toBe(2);
    expect(parsed.kind).toBe("member");
  });
});

describe("serializeDirectorySearchParams", () => {
  it("omits default values and resets cleanly for navigation", () => {
    const qs = serializeDirectorySearchParams({
      kind: "all",
      sort: "name",
      order: "asc",
      page: 1,
      pageSize: DIRECTORY_SEARCH_DEFAULT_PAGE_SIZE,
      q: "react",
      position: "PM",
    });
    expect(qs).toContain("q=react");
    expect(qs).toContain("position=PM");
    expect(qs).not.toContain("kind=");
    expect(qs).not.toContain("page=");
  });

  it("includes page when > 1 so pagination state survives navigation", () => {
    const qs = serializeDirectorySearchParams({
      kind: "alumni",
      sort: "name",
      order: "asc",
      page: 4,
      pageSize: DIRECTORY_SEARCH_DEFAULT_PAGE_SIZE,
    });
    expect(qs).toContain("page=4");
    expect(qs).toContain("kind=alumni");
  });

  it("preserves non-default pageSize and omits page on filter-only serialize", () => {
    const qs = serializeDirectorySearchParams({
      kind: "member",
      sort: "graduationYear",
      order: "desc",
      page: 1,
      pageSize: 40,
      q: "design",
      chapterId: "cjld2cjxh0000qzrmn831i7rn",
    });
    expect(qs).toContain("pageSize=40");
    expect(qs).toContain("sort=graduationYear");
    expect(qs).toContain("order=desc");
    expect(qs).toContain("kind=member");
    expect(qs).toContain("chapterId=");
    expect(qs).not.toContain("page=");
  });
});

describe("text filters (major, location)", () => {
  it("trims and drops empty values", () => {
    expect(parseDirectorySearchParams({ major: "  Info Sci  " }).major).toBe(
      "Info Sci"
    );
    expect(parseDirectorySearchParams({ major: "   " }).major).toBeUndefined();
    expect(
      parseDirectorySearchParams({ location: "" }).location
    ).toBeUndefined();
  });

  it("caps length like the keyword filter", () => {
    const long = "x".repeat(500);
    expect(parseDirectorySearchParams({ major: long }).major).toHaveLength(120);
    expect(
      parseDirectorySearchParams({ location: long }).location
    ).toHaveLength(120);
  });
});

describe("list filters (skills, interests)", () => {
  it("read every repeated value instead of only the first", () => {
    expect(
      parseDirectorySearchParams({ skills: ["React", "Go"] }).skills
    ).toEqual(["React", "Go"]);
  });

  it("accept the comma-separated spelling a GET form submits", () => {
    expect(parseDirectorySearchParams({ skills: "React, Go" }).skills).toEqual([
      "React",
      "Go",
    ]);
    // Mixed spellings in one URL still normalize to one list.
    expect(
      parseDirectorySearchParams({ interests: ["a,b", "c"] }).interests
    ).toEqual(["a", "b", "c"]);
  });

  it("dedupe case-insensitively, keeping first-seen casing", () => {
    expect(
      parseDirectorySearchParams({ skills: ["React", "react", " REACT "] })
        .skills
    ).toEqual(["React"]);
  });

  it("drop empties and undefined rather than filtering on nothing", () => {
    expect(
      parseDirectorySearchParams({ skills: ["", "  "] }).skills
    ).toBeUndefined();
    expect(parseDirectorySearchParams({}).skills).toBeUndefined();
    expect(parseDirectorySearchParams({ skills: "," }).skills).toBeUndefined();
  });

  it("cap the number of tags, since each one is its own ANDed subquery", () => {
    const many = Array.from({ length: 50 }, (_, i) => `tag${i}`);
    expect(parseDirectorySearchParams({ skills: many }).skills).toHaveLength(
      DIRECTORY_SEARCH_MAX_TAGS
    );
  });

  it("read repeated keys from URLSearchParams too", () => {
    const sp = new URLSearchParams("skills=React&skills=Go&interests=Civic");
    const parsed = parseDirectorySearchParams(sp);
    expect(parsed.skills).toEqual(["React", "Go"]);
    expect(parsed.interests).toEqual(["Civic"]);
  });
});

describe("serializing the new filters", () => {
  it("round-trips every tag, so paging does not silently drop filters", () => {
    const params = parseDirectorySearchParams({
      skills: ["React", "Go"],
      interests: "Civic tech",
      major: "Information",
      location: "Ithaca",
    });

    const qs = serializeDirectorySearchParams({ ...params, page: 3 });
    expect(qs).toContain("skills=React");
    expect(qs).toContain("skills=Go");
    expect(qs).toContain("page=3");

    // The actual guarantee: what comes back out equals what went in.
    const reparsed = parseDirectorySearchParams(new URLSearchParams(qs));
    expect(reparsed.skills).toEqual(["React", "Go"]);
    expect(reparsed.interests).toEqual(["Civic tech"]);
    expect(reparsed.major).toBe("Information");
    expect(reparsed.location).toBe("Ithaca");
    expect(reparsed.page).toBe(3);
  });

  it("omits the list filters entirely when unset", () => {
    const qs = serializeDirectorySearchParams({
      kind: "all",
      sort: "name",
      order: "asc",
      page: 1,
      pageSize: DIRECTORY_SEARCH_DEFAULT_PAGE_SIZE,
    });
    expect(qs).not.toContain("skills");
    expect(qs).not.toContain("interests");
    expect(qs).not.toContain("major");
    expect(qs).not.toContain("location");
  });
});
