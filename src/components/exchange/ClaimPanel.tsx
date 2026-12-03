"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { ClaimActions } from "@/components/exchange/ClaimActions";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  FormDescription,
  FormField,
  FormLabel,
  FormTextarea,
} from "@/components/ui/Form";
import { browserRequest, GraphQLRequestError } from "@/lib/graphql/request";
import type { ClaimPanelMode } from "@/lib/sourced-projects/claim-view";
import { formatDate } from "@/lib/sourced-projects/labels";
import {
  createListingsApi,
  type ListingDetail,
} from "@/lib/sourced-projects/listings-api";

const listingsApi = createListingsApi(browserRequest);

// The claim button and request form for a lead of another chapter.
function RequestClaim({
  listing,
  maxMessageLength,
}: {
  listing: Pick<ListingDetail, "id" | "sourcingChapter">;
  maxMessageLength: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [composing, setComposing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!composing) {
    return (
      <>
        <p>
          Want your chapter to take this on? {listing.sourcingChapter.name} will
          review your request.
        </p>
        <Button
          variant="brand"
          className="h-41 w-full px-12"
          onClick={() => setComposing(true)}
        >
          Request this project
        </Button>
      </>
    );
  }

  return (
    <form
      className="space-y-12"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        startTransition(async () => {
          try {
            await listingsApi.requestClaim(listing.id, message.trim() || null);
            router.refresh();
          } catch (err) {
            setError(
              err instanceof GraphQLRequestError
                ? err.message
                : "Couldn't send the request. Try again."
            );
          }
        });
      }}
    >
      <FormField>
        <FormLabel>
          Message to {listing.sourcingChapter.name}
          <span className="text-x-ink/70"> (optional)</span>
        </FormLabel>
        <FormDescription>
          Who would work on it and when you could start.
        </FormDescription>
        <FormTextarea
          rows={4}
          value={message}
          onValueChange={setMessage}
          maxLength={maxMessageLength}
          disabled={pending}
          autoFocus
        />
      </FormField>
      <div className="flex gap-8">
        <Button
          type="submit"
          variant="brand"
          className="h-36 px-12"
          disabled={pending}
        >
          {pending ? "Sending…" : "Send request"}
        </Button>
        <Button
          type="button"
          variant="x-outline"
          className="h-36 px-12"
          onClick={() => setComposing(false)}
          disabled={pending}
        >
          Cancel
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-red">
          {error}
        </p>
      )}
    </form>
  );
}

// Claim status and actions on a listing's page. `mode` comes from
// claimPanelMode on the server, so only actions the API allows are shown.
export function ClaimPanel({
  listing,
  mode,
  maxMessageLength,
}: {
  listing: Pick<
    ListingDetail,
    "id" | "status" | "activeClaim" | "sourcingChapter"
  >;
  mode: ClaimPanelMode;
  maxMessageLength: number;
}) {
  const claim = listing.activeClaim;
  const chapter = claim && (
    <strong className="font-semibold">{claim.claimingChapter.name}</strong>
  );

  let body: ReactNode;
  switch (mode) {
    case "request":
      body = (
        <RequestClaim listing={listing} maxMessageLength={maxMessageLength} />
      );
      break;

    case "review":
      body = (
        <>
          <p>
            {chapter} requested this project on {formatDate(claim!.requestedAt)}
            .
          </p>
          {claim!.message && (
            <blockquote className="border-x-line text-x-ink border-l-2 pl-12 whitespace-pre-line">
              {claim!.message}
            </blockquote>
          )}
          <ClaimActions claimId={claim!.id} actions={["approve", "reject"]} />
        </>
      );
      break;

    case "requested":
      body = (
        <>
          <p>
            Your chapter requested this project on{" "}
            {formatDate(claim!.requestedAt)}. {listing.sourcingChapter.name} has
            been notified.
          </p>
          <ClaimActions claimId={claim!.id} actions={["withdraw"]} />
        </>
      );
      break;

    case "claimed-by-you":
      body = (
        <>
          <p>
            Your chapter is working on this project. The client&apos;s contact
            details are below.
          </p>
          <ClaimActions claimId={claim!.id} actions={["abandon"]} />
        </>
      );
      break;

    case "claimed-from-you":
      body = (
        <>
          <p>
            {chapter} is working on this project
            {claim!.resolvedAt &&
              ` (approved ${formatDate(claim!.resolvedAt)})`}
            .
          </p>
          <ClaimActions claimId={claim!.id} actions={["abandon"]} />
        </>
      );
      break;

    case "unclaimed":
      body = (
        <p>
          No chapter has requested this yet. {listing.sourcingChapter.name}
          &apos;s leads get an email when one does.
        </p>
      );
      break;

    case "info":
      body = (
        <p>
          {claim ? (
            <>
              {chapter}{" "}
              {claim.status === "PENDING"
                ? "has requested this project."
                : "is working on this project."}
            </>
          ) : listing.status === "AVAILABLE" ? (
            "Chapter leads can request this project for their chapter."
          ) : (
            "This project isn't open for requests."
          )}
        </p>
      );
      break;
  }

  return (
    <Card className="border-x-line bg-x-card text-x-ink space-y-12 rounded-[7px] p-20 text-[14px] leading-[19px]">
      <h2 className="text-x-navy text-[18px] leading-[22px] font-[700]">
        Request
      </h2>
      {body}
    </Card>
  );
}
