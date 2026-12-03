"use client";

import Link from "next/link";
import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/exchange/EmptyState";
import { Button } from "@/components/ui/Button";

// Shown when an Exchange page fails to load, e.g. the database is down.
export default function ExchangeError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div
      className="from-x-canvas to-x-canvas-end h-full overflow-y-auto bg-linear-to-b px-24 pt-48 md:px-68"
      role="alert"
    >
      <EmptyState
        icon={TriangleAlert}
        title="Something went wrong"
        action={
          <div className="flex gap-8">
            <Button variant="brand" className="h-41 px-16" onClick={reset}>
              Try again
            </Button>
            <Link
              href="/exchange"
              className="btn btn-x btn-x-outline h-41 px-16"
            >
              Back to the Exchange
            </Link>
          </div>
        }
      >
        We couldn&apos;t load this page. Try again, and if it keeps happening,
        let your tech lead know.
        {error.digest && (
          <span className="text-x-ink/70 block pt-4 text-[12px]">
            Error reference: {error.digest}
          </span>
        )}
      </EmptyState>
    </div>
  );
}
