import { Check, TriangleAlert } from "lucide-react";
import { formatDate } from "@/lib/sourced-projects/labels";
import { isStale, STALE_AFTER_DAYS } from "@/lib/sourced-projects/verification";
import { cn } from "@/lib/utils";

// "Verified <date>", flagged when the sourcing chapter hasn't confirmed the
// listing in STALE_AFTER_DAYS.
export function VerifiedDate({
  lastVerifiedAt,
  className,
}: {
  lastVerifiedAt: string;
  className?: string;
}) {
  const stale = isStale(lastVerifiedAt);
  const Icon = stale ? TriangleAlert : Check;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-4",
        className,
        // After className so the warning color wins over a muted one.
        stale && "text-(--badge-orange-fg)"
      )}
      title={
        stale ? `Not verified in over ${STALE_AFTER_DAYS} days` : undefined
      }
    >
      Verified {formatDate(lastVerifiedAt)}
      <Icon size={12} strokeWidth={2} aria-hidden />
      {stale && <span className="sr-only">, may be out of date</span>}
    </span>
  );
}
