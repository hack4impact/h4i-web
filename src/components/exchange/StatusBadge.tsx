import type { ClaimStatus, SourcedProjectStatus } from "@prisma/client";
import { Badge, type BadgeColor } from "@/components/ui/Badge";
import {
  CLAIM_STATUS_LABELS,
  STATUS_LABELS,
} from "@/lib/sourced-projects/labels";

const statusColors: Record<SourcedProjectStatus, BadgeColor> = {
  AVAILABLE: "green",
  CLAIM_PENDING: "orange",
  CLAIMED: "blue",
  IN_PROGRESS: "purple",
  COMPLETED: "grey",
  ARCHIVED: "grey",
};

const claimStatusColors: Record<ClaimStatus, BadgeColor> = {
  PENDING: "orange",
  APPROVED: "green",
  REJECTED: "grey",
  WITHDRAWN: "grey",
  EXPIRED: "grey",
  ABANDONED: "grey",
};

export function StatusBadge({ status }: { status: SourcedProjectStatus }) {
  return <Badge label={STATUS_LABELS[status]} color={statusColors[status]} />;
}

export function ClaimStatusBadge({ status }: { status: ClaimStatus }) {
  return (
    <Badge
      label={CLAIM_STATUS_LABELS[status]}
      color={claimStatusColors[status]}
    />
  );
}
