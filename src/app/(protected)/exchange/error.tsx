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
      className="bg-x-canvas h-full overflow-y-auto px-32 pt-48"
      role="alert"
    >
      <EmptyState
        icon={TriangleAlert}
        title="Something went wrong"
        action={
          <div className="flex gap-8">
            <Button variant="high-contrast" onClick={reset}>
              Try again
            </Button>
            <Link href="/exchange" className="btn btn-ghost">
              Back to projects
            </Link>
          </div>
        }
      >
        We couldn&apos;t load this page. Try again, and if it keeps happening,
        let your tech lead know.
        {error.digest && (
          <span className="text-gray-3 block pt-4">
            Error reference: {error.digest}
          </span>
        )}
      </EmptyState>
    </div>
  );
}
