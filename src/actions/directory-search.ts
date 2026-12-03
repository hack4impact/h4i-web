"use server";

import { db } from "@/lib/db";
import { assertSession } from "@/lib/auth/guards";
import { searchDirectoryProfiles } from "@/lib/directory/search";
import { memberFacingDirectoryWhere } from "@/lib/directory/visibility";
import {
  parseDirectorySearchParams,
  serializeDirectorySearchParams,
  type DirectorySearchParams,
} from "@/lib/validators/directory-search";

/**
 * Authenticated directory search. Visibility is enforced inside
 * `searchDirectoryProfiles` from `MEMBER_FACING_VISIBILITY`.
 */
export async function searchDirectory(
  input?:
    | URLSearchParams
    | Record<string, string | string[] | undefined>
    | DirectorySearchParams
) {
  await assertSession();

  // Server actions are public endpoints, so never trust an already-parsed
  // object from the client: round-trip it through the URL format and parse it
  // again, which applies every limit (page size, tag count, string lengths).
  const looksParsed =
    input &&
    typeof input === "object" &&
    !(input instanceof URLSearchParams) &&
    "page" in input &&
    "pageSize" in input;
  const params = parseDirectorySearchParams(
    looksParsed
      ? new URLSearchParams(
          serializeDirectorySearchParams(input as DirectorySearchParams)
        )
      : (input as
          | URLSearchParams
          | Record<string, string | string[] | undefined>
          | undefined)
  );

  return searchDirectoryProfiles(db, params);
}

/**
 * Chapters for the directory filter dropdown.
 * Session-gated like other directory actions. Only chapters that have at least
 * one member-facing-visible Member or Alumni row — uses the same
 * `memberFacingDirectoryWhere` predicate as search.
 */
export async function listDirectoryChapters() {
  await assertSession();

  return db.chapter.findMany({
    where: {
      OR: [
        { members: { some: memberFacingDirectoryWhere } },
        { alumni: { some: memberFacingDirectoryWhere } },
      ],
    },
    select: { id: true, name: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
  });
}
