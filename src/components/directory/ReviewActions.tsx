"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, X } from "lucide-react";
import {
  adminApproveProfile,
  adminRejectProfile,
} from "@/actions/directory-admin";
import { Button } from "@/components/ui/Button";

// Approve / reject a directory profile (National Admins). The server action
// checks the role again and writes the audit row.
export function ReviewActions({
  kind,
  id,
  name,
  status,
  compact = false,
}: {
  kind: "MEMBER" | "ALUMNI";
  id: string;
  name: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  compact?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: typeof adminApproveProfile) {
    setError(null);
    startTransition(async () => {
      try {
        await action(kind, id);
        router.refresh();
      } catch {
        setError("Couldn't update this profile. Try again.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-6">
        {status !== "APPROVED" && (
          <Button
            variant="brand"
            className={
              compact ? "h-28 gap-4 px-10 text-[13px]" : "h-36 gap-6 px-12"
            }
            disabled={pending}
            aria-label={`Approve ${name}`}
            onClick={() => run(adminApproveProfile)}
          >
            <Check size={14} aria-hidden="true" />
            Approve
          </Button>
        )}
        {status === "PENDING" && (
          <Button
            variant="x-outline"
            className={
              compact ? "h-28 gap-4 px-10 text-[13px]" : "h-36 gap-6 px-12"
            }
            disabled={pending}
            aria-label={`Reject ${name}`}
            onClick={() => run(adminRejectProfile)}
          >
            <X size={14} aria-hidden="true" />
            Reject
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-red text-[12px]">
          {error}
        </p>
      )}
    </div>
  );
}
