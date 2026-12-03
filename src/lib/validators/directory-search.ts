import { z } from "zod";
import {
  DIRECTORY_POSITIONS,
  type DirectoryPositionName,
} from "@/lib/directory/role-mappings";
import { normalizeTagList } from "@/lib/validators/directory-profile";

/**
 * Directory list/search query parameters.
 *
 * Defaults (documented for callers and the members page):
 *   q              — omitted / empty after trim → no keyword filter
 *   chapterId      — optional cuid; invalid values ignored
 *   position       — DirectoryPosition enum; invalid ignored
 *   graduationYear — integer in the same window as profile validators; invalid ignored
 *   major          — case-insensitive substring; empty after trim → no filter
 *   location       — case-insensitive substring; empty after trim → no filter
 *   skills         — repeatable or comma-separated; exact tag match, ANDed
 *   interests      — repeatable or comma-separated; exact tag match, ANDed
 *   kind           — "all" | "member" | "alumni" (default "all")
 *   sort           — "name" | "graduationYear" (default "name")
 *   order          — "asc" | "desc" (default "asc")
 *   page           — 1-based; default 1; non-numeric / <1 → 1
 *   pageSize       — default 20; max 50; non-numeric / <1 → default; >max → max
 *
 * Repeated query keys: the first value wins (URLSearchParams.get semantics) for
 * every scalar param. The list params — skills and interests — are the
 * exception: they read EVERY value, so `?skills=react&skills=go` filters on
 * both. They are deduped case-insensitively by normalizeTagList, the same
 * helper that normalizes the tags stored on a profile, so a filter tag and a
 * profile tag can never disagree about what counts as a duplicate.
 *
 * Text filters (major, location) are substring matches; tag filters (skills,
 * interests) are exact. A member's major is prose someone typed, so "info"
 * should find "Information Science"; a skill is a discrete tag chosen from a
 * list, so "Go" must not match "Google Cloud".
 *
 * Unsupported keys are ignored. Malformed input never throws — it normalizes.
 */

export const DIRECTORY_SEARCH_DEFAULT_PAGE_SIZE = 20;
export const DIRECTORY_SEARCH_MAX_PAGE_SIZE = 50;
/** Hard cap so OFFSET = (page-1)*pageSize stays bounded for abusive inputs. */
export const DIRECTORY_SEARCH_MAX_PAGE = 1_000;
export const DIRECTORY_SEARCH_MAX_QUERY_LENGTH = 120;
/**
 * Cap on tags per list filter. Each tag becomes its own ANDed EXISTS subquery,
 * so an uncapped list is a cheap way to make the planner do real work.
 */
export const DIRECTORY_SEARCH_MAX_TAGS = 10;

export const DIRECTORY_SEARCH_KINDS = ["all", "member", "alumni"] as const;
export type DirectorySearchKind = (typeof DIRECTORY_SEARCH_KINDS)[number];

export const DIRECTORY_SEARCH_SORTS = ["name", "graduationYear"] as const;
export type DirectorySearchSort = (typeof DIRECTORY_SEARCH_SORTS)[number];

export const DIRECTORY_SEARCH_ORDERS = ["asc", "desc"] as const;
export type DirectorySearchOrder = (typeof DIRECTORY_SEARCH_ORDERS)[number];

const positionSet = new Set<string>(DIRECTORY_POSITIONS);
const kindSet = new Set<string>(DIRECTORY_SEARCH_KINDS);
const sortSet = new Set<string>(DIRECTORY_SEARCH_SORTS);
const orderSet = new Set<string>(DIRECTORY_SEARCH_ORDERS);

const currentYear = new Date().getFullYear();
const minGraduationYear = 1990;
const maxGraduationYear = currentYear + 8;

const cuidSchema = z.string().cuid();

export type DirectorySearchParams = {
  q?: string;
  chapterId?: string;
  position?: DirectoryPositionName;
  graduationYear?: number;
  major?: string;
  location?: string;
  skills?: string[];
  interests?: string[];
  kind: DirectorySearchKind;
  sort: DirectorySearchSort;
  order: DirectorySearchOrder;
  page: number;
  pageSize: number;
};

function firstString(
  value: string | string[] | undefined | null
): string | undefined {
  if (value == null) return undefined;
  if (Array.isArray(value)) return value[0];
  return value;
}

function parsePositiveInt(
  raw: string | undefined,
  fallback: number,
  max?: number
): number {
  if (raw == null || raw.trim() === "") return fallback;
  // Reject scientific notation / decimals; parseInt("1e9") → 1, but also
  // clamp absurd magnitudes so OFFSET cannot explode.
  if (!/^\d+$/.test(raw.trim())) return fallback;
  const n = Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(n) || n < 1) return fallback;
  if (max != null && n > max) return max;
  return n;
}

/**
 * Normalize a loose query-param bag (Next.js searchParams or URLSearchParams)
 * into a safe DirectorySearchParams value. Never throws.
 */
export function parseDirectorySearchParams(
  input:
    | URLSearchParams
    | Record<string, string | string[] | undefined>
    | undefined
    | null
): DirectorySearchParams {
  const read = (key: string): string | undefined => {
    if (!input) return undefined;
    if (input instanceof URLSearchParams) {
      const v = input.get(key);
      return v == null ? undefined : v;
    }
    return firstString(input[key]);
  };

  const rawQ = read("q")?.trim() ?? "";
  const q =
    rawQ.length === 0
      ? undefined
      : rawQ.slice(0, DIRECTORY_SEARCH_MAX_QUERY_LENGTH);

  const rawChapter = read("chapterId")?.trim();
  let chapterId: string | undefined;
  if (rawChapter) {
    const parsed = cuidSchema.safeParse(rawChapter);
    if (parsed.success) chapterId = parsed.data;
  }

  const rawPosition = read("position")?.trim();
  const position =
    rawPosition && positionSet.has(rawPosition)
      ? (rawPosition as DirectoryPositionName)
      : undefined;

  const rawYear = read("graduationYear")?.trim();
  let graduationYear: number | undefined;
  if (rawYear) {
    const year = Number.parseInt(rawYear, 10);
    if (
      Number.isFinite(year) &&
      year >= minGraduationYear &&
      year <= maxGraduationYear
    ) {
      graduationYear = year;
    }
  }

  // Unlike `read`, this takes EVERY value for the key. Next.js hands repeated
  // query params through as string[]; URLSearchParams needs getAll().
  const readList = (key: string): string[] => {
    if (!input) return [];
    if (input instanceof URLSearchParams) return input.getAll(key);
    const value = input[key];
    if (value == null) return [];
    return Array.isArray(value) ? value : [value];
  };

  const readText = (key: string): string | undefined => {
    const raw = read(key)?.trim() ?? "";
    return raw.length === 0
      ? undefined
      : raw.slice(0, DIRECTORY_SEARCH_MAX_QUERY_LENGTH);
  };

  const readTags = (key: string): string[] | undefined => {
    // Two accepted spellings, because the filter UI is a plain GET form and a
    // native input cannot emit a repeated key: `?skills=react&skills=go` (what
    // serializeDirectorySearchParams writes) and `?skills=react,go` (what a
    // single text box submits). Both normalize to the same list.
    const raw = readList(key).flatMap((value) => value.split(","));
    // normalizeTagList trims, drops empties and over-long entries, and dedupes
    // case-insensitively while keeping first-seen casing.
    const tags = normalizeTagList(raw).slice(0, DIRECTORY_SEARCH_MAX_TAGS);
    return tags.length === 0 ? undefined : tags;
  };

  const major = readText("major");
  const location = readText("location");
  const skills = readTags("skills");
  const interests = readTags("interests");

  const rawKind = read("kind")?.trim().toLowerCase();
  const kind =
    rawKind && kindSet.has(rawKind) ? (rawKind as DirectorySearchKind) : "all";

  const rawSort = read("sort")?.trim();
  const sort =
    rawSort && sortSet.has(rawSort) ? (rawSort as DirectorySearchSort) : "name";

  const rawOrder = read("order")?.trim().toLowerCase();
  const order =
    rawOrder && orderSet.has(rawOrder)
      ? (rawOrder as DirectorySearchOrder)
      : "asc";

  const page = parsePositiveInt(read("page"), 1, DIRECTORY_SEARCH_MAX_PAGE);
  const pageSize = parsePositiveInt(
    read("pageSize"),
    DIRECTORY_SEARCH_DEFAULT_PAGE_SIZE,
    DIRECTORY_SEARCH_MAX_PAGE_SIZE
  );

  return {
    q,
    chapterId,
    position,
    graduationYear,
    major,
    location,
    skills,
    interests,
    kind,
    sort,
    order,
    page,
    pageSize,
  };
}

/** Build a query-string (without leading ?) from normalized params, omitting defaults. */
export function serializeDirectorySearchParams(
  params: DirectorySearchParams
): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.chapterId) sp.set("chapterId", params.chapterId);
  if (params.position) sp.set("position", params.position);
  if (params.graduationYear != null) {
    sp.set("graduationYear", String(params.graduationYear));
  }
  if (params.major) sp.set("major", params.major);
  if (params.location) sp.set("location", params.location);
  // append, not set: every tag has to survive the round trip, or a filtered
  // search silently loses its tags the moment the user pages or sorts, since
  // those links are rebuilt from here.
  for (const skill of params.skills ?? []) sp.append("skills", skill);
  for (const interest of params.interests ?? [])
    sp.append("interests", interest);
  if (params.kind !== "all") sp.set("kind", params.kind);
  if (params.sort !== "name") sp.set("sort", params.sort);
  if (params.order !== "asc") sp.set("order", params.order);
  if (params.page !== 1) sp.set("page", String(params.page));
  if (params.pageSize !== DIRECTORY_SEARCH_DEFAULT_PAGE_SIZE) {
    sp.set("pageSize", String(params.pageSize));
  }
  return sp.toString();
}
