import { describe, expect, it } from "vitest";
import { MAX_SEARCH_LENGTH } from "@/lib/sourced-projects/listing-input";
import {
  hasListingQuery,
  OPEN_STATUSES,
  parseListingSearchParams,
  statusParamOf,
} from "@/lib/sourced-projects/listing-search";

const OPEN = { statusIn: [...OPEN_STATUSES] };

describe("parseListingSearchParams", () => {
  it("reads search and every filter", () => {
    expect(
      parseListingSearchParams({
        q: " tutoring ",
        status: "AVAILABLE",
        cause: "EDUCATION",
        chapter: "chapter-uiuc",
      })
    ).toEqual({
      search: "tutoring",
      filter: {
        status: "AVAILABLE",
        causeArea: "EDUCATION",
        sourcingChapterId: "chapter-uiuc",
      },
    });
  });

  it("shows only open listings by default", () => {
    const query = parseListingSearchParams({});
    expect(query).toEqual({ filter: OPEN });
    expect(statusParamOf(query)).toBe("");
    expect(hasListingQuery(query)).toBe(false);
  });

  it("drops the status filter for status=ALL", () => {
    const query = parseListingSearchParams({ status: "ALL" });
    expect(query).toEqual({});
    expect(statusParamOf(query)).toBe("ALL");
    expect(hasListingQuery(query)).toBe(true);
  });

  it("falls back to the default for unknown values and blank params", () => {
    expect(
      parseListingSearchParams({
        status: "DELETED",
        cause: "toString",
        q: "   ",
        chapter: "",
      })
    ).toEqual({ filter: OPEN });
  });

  it("uses the first value of a repeated param", () => {
    expect(
      parseListingSearchParams({ status: ["CLAIMED", "AVAILABLE"] })
    ).toEqual({ filter: { status: "CLAIMED" } });
  });

  it("counts any search or filter as a query", () => {
    expect(hasListingQuery(parseListingSearchParams({ q: "food" }))).toBe(true);
    expect(hasListingQuery(parseListingSearchParams({ cause: "HEALTH" }))).toBe(
      true
    );
    expect(
      hasListingQuery(parseListingSearchParams({ status: "CLAIMED" }))
    ).toBe(true);
  });

  it("caps the search length", () => {
    const query = parseListingSearchParams({ q: "a".repeat(500) });
    expect(query.search).toHaveLength(MAX_SEARCH_LENGTH);
  });
});
