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
        <p className="text-gray-2">
          Want your chapter to take this on? {listing.sourcingChapter.name} will
          review your request.
        </p>
        <Button
          variant="brand"
          size="lg"
          className="w-full"
          onClick={() => setComposing(true)}
        >
          Claim this project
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
          <span className="text-gray-3"> (optional)</span>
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
        <Button type="submit" variant="brand" disabled={pending}>
          {pending ? "Sending…" : "Send request"}
        </Button>
        <Button
          type="button"
          variant="ghost"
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
    <strong className="text-gray-1">{claim.claimingChapter.name}</strong>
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
          <p className="text-gray-2">
            {chapter} requested this project on {formatDate(claim!.requestedAt)}
            .
          </p>
          {claim!.message && (
            <blockquote className="border-separator text-gray-2 border-l-2 pl-12 whitespace-pre-line">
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
          <p className="text-gray-2">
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
          <p className="text-gray-2">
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
          <p className="text-gray-2">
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
        <p className="text-gray-2">
          No chapter has claimed this yet. {listing.sourcingChapter.name}
          &apos;s leads get an email when one does.
        </p>
      );
      break;

    case "info":
      body = (
        <p className="text-gray-2">
          {claim ? (
            <>
              {chapter}{" "}
              {claim.status === "PENDING"
                ? "has requested this project."
                : "is working on this project."}
            </>
          ) : listing.status === "AVAILABLE" ? (
            "Chapter leads can claim this project for their chapter."
          ) : (
            "This project isn't open for claims."
          )}
        </p>
      );
      break;
  }

  return (
    <Card className="rounded-6 border-x-line bg-x-card space-y-12 p-20">
      <h2 className="text-x-navy text-xl font-semibold">Claim</h2>
      {body}
    </Card>
  );
}
