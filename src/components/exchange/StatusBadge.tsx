import type { ClaimStatus, SourcedProjectStatus } from "@prisma/client";
import {
  CLAIM_STATUS_LABELS,
  STATUS_LABELS,
} from "@/lib/sourced-projects/labels";
import { cn } from "@/lib/utils";

// Status pills from the IMA 2026 design: 21px tall, 7px radius, 12px semibold.
export type PillTone = "green" | "orange" | "blue" | "grey";

const toneClasses: Record<PillTone, string> = {
  green: "bg-x-green-bg text-x-green-fg",
  orange: "bg-x-orange-bg text-x-orange-fg",
  blue: "bg-x-blue-bg text-x-blue-fg",
  grey: "bg-x-grey-bg text-x-grey-fg",
};

const statusTones: Record<SourcedProjectStatus, PillTone> = {
  AVAILABLE: "green",
  CLAIM_PENDING: "orange",
  CLAIMED: "blue",
  IN_PROGRESS: "blue",
  COMPLETED: "grey",
  ARCHIVED: "grey",
};

const claimStatusTones: Record<ClaimStatus, PillTone> = {
  PENDING: "orange",
  APPROVED: "blue",
  REJECTED: "grey",
  WITHDRAWN: "grey",
  EXPIRED: "grey",
  ABANDONED: "grey",
};

export function Pill({ label, tone }: { label: string; tone: PillTone }) {
  return (
    <span
      className={cn(
        "inline-flex h-21 items-center rounded-[7px] px-8 text-[12px] leading-none font-semibold whitespace-nowrap",
        toneClasses[tone]
      )}
    >
      {label}
    </span>
  );
}

export function StatusBadge({ status }: { status: SourcedProjectStatus }) {
  return <Pill label={STATUS_LABELS[status]} tone={statusTones[status]} />;
}

export function ClaimStatusBadge({ status }: { status: ClaimStatus }) {
  return (
    <Pill label={CLAIM_STATUS_LABELS[status]} tone={claimStatusTones[status]} />
  );
}
