import { describe, expect, it } from "vitest";
import { isStale, STALE_AFTER_DAYS } from "@/lib/sourced-projects/verification";

const now = new Date("2026-12-01T12:00:00.000Z");
const daysAgo = (days: number) =>
  new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

describe("isStale", () => {
  it("is fresh up to the limit", () => {
    expect(isStale(daysAgo(0), now)).toBe(false);
    expect(isStale(daysAgo(STALE_AFTER_DAYS), now)).toBe(false);
  });

  it("is stale past the limit", () => {
    expect(isStale(daysAgo(STALE_AFTER_DAYS + 1), now)).toBe(true);
  });
});
