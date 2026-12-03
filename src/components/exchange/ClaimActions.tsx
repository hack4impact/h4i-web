"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { browserRequest, GraphQLRequestError } from "@/lib/graphql/request";
import {
  createListingsApi,
  type ClaimAction,
} from "@/lib/sourced-projects/listings-api";

const listingsApi = createListingsApi(browserRequest);

const LABELS: Record<ClaimAction, string> = {
  approve: "Approve",
  reject: "Reject",
  withdraw: "Withdraw request",
  abandon: "Give up match",
};

// Actions that undo something ask for a second click before they run.
const CONFIRM: Partial<Record<ClaimAction, string>> = {
  reject: "Reject this request?",
  withdraw: "Withdraw your chapter's request?",
  abandon: "Give up this match so other chapters can request the project?",
};

// Buttons for approve/reject/withdraw/abandon on one claim. The first action
// is the primary button. The page refreshes from the server afterwards.
export function ClaimActions({
  claimId,
  actions,
}: {
  claimId: string;
  actions: ClaimAction[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState<ClaimAction | null>(null);
  const [error, setError] = useState<string | null>(null);

  function act(action: ClaimAction) {
    if (CONFIRM[action] && confirming !== action) {
      setConfirming(action);
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        await listingsApi.resolveClaim(claimId, action);
        setConfirming(null);
        router.refresh();
      } catch (err) {
        setConfirming(null);
        setError(
          err instanceof GraphQLRequestError
            ? err.message
            : "Something went wrong. Try again."
        );
      }
    });
  }

  return (
    <div className="space-y-8">
      {confirming ? (
        <div className="flex flex-wrap items-center gap-8" role="group">
          <span className="text-x-ink/80">{CONFIRM[confirming]}</span>
          <Button
            variant="brand"
            className="h-28 px-10 text-[13px]"
            onClick={() => act(confirming)}
            disabled={pending}
            autoFocus
          >
            {pending ? "Saving…" : `Yes, ${LABELS[confirming].toLowerCase()}`}
          </Button>
          <Button
            variant="x-outline"
            className="h-28 px-10 text-[13px]"
            onClick={() => setConfirming(null)}
            disabled={pending}
          >
            Cancel
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-8">
          {actions.map((action, index) => (
            <Button
              key={action}
              // Giving up a match undoes work, so it's never the main button.
              variant={
                index === 0 && action !== "abandon" ? "brand" : "x-outline"
              }
              className="h-28 px-10 text-[13px]"
              onClick={() => act(action)}
              disabled={pending}
            >
              {pending && !CONFIRM[action] ? "Saving…" : LABELS[action]}
            </Button>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="text-red">
          {error}
        </p>
      )}
    </div>
  );
}
