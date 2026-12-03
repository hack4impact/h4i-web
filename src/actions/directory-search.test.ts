import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  assertSession: vi.fn(),
  searchDirectoryProfiles: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/auth/guards", () => ({ assertSession: mocks.assertSession }));
vi.mock("@/lib/directory/search", () => ({
  searchDirectoryProfiles: mocks.searchDirectoryProfiles,
}));

import { searchDirectory } from "./directory-search";
import {
  DIRECTORY_SEARCH_MAX_PAGE_SIZE,
  DIRECTORY_SEARCH_MAX_TAGS,
  parseDirectorySearchParams,
  type DirectorySearchParams,
} from "@/lib/validators/directory-search";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.assertSession.mockResolvedValue({ user: { id: "u1", role: "MEMBER" } });
  mocks.searchDirectoryProfiles.mockResolvedValue({ items: [] });
});

const searchedWith = (): DirectorySearchParams =>
  mocks.searchDirectoryProfiles.mock.calls[0][1];

describe("searchDirectory", () => {
  it("re-applies limits to an already-parsed object sent by a client", async () => {
    const forged = {
      ...parseDirectorySearchParams({}),
      pageSize: 100_000,
      skills: Array.from({ length: 5_000 }, (_, i) => `skill${i}`),
    } as DirectorySearchParams;

    await searchDirectory(forged);

    expect(searchedWith().pageSize).toBe(DIRECTORY_SEARCH_MAX_PAGE_SIZE);
    expect(searchedWith().skills).toHaveLength(DIRECTORY_SEARCH_MAX_TAGS);
  });

  it("keeps valid parsed params unchanged", async () => {
    const params = parseDirectorySearchParams({
      major: "Computer Science",
      skills: ["React", "Python"],
      page: "2",
    });

    await searchDirectory(params);

    expect(searchedWith()).toEqual(params);
  });

  it("requires a session", async () => {
    mocks.assertSession.mockRejectedValue(new Error("Unauthorized"));
    await expect(searchDirectory({})).rejects.toThrow("Unauthorized");
    expect(mocks.searchDirectoryProfiles).not.toHaveBeenCalled();
  });
});
