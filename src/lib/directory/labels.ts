import type { DirectoryPositionName } from "@/lib/directory/role-mappings";

/** How directory positions read in the UI (the enum values are codes). */
export const POSITION_LABELS: Record<DirectoryPositionName, string> = {
  PM: "Project Lead",
  TL: "Tech Lead",
  DEVELOPER: "Developer",
  DESIGNER: "Designer",
  BUSINESS: "Business",
};

export function positionLabel(position: string | null | undefined) {
  if (!position) return null;
  return POSITION_LABELS[position as DirectoryPositionName] ?? position;
}

export const KIND_LABELS = { member: "Member", alumni: "Alumni" } as const;

export const APPROVAL_LABELS = {
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
} as const;
