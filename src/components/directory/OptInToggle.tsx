"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { consentToDirectoryProfile } from "@/actions/directory-admin";
import { Button } from "@/components/ui/Button";

// The owner's consent to appear in the directory. It only takes effect once a
// National Admin has approved the profile.
export function OptInToggle({
  kind,
  id,
  optedIn,
}: {
  kind: "MEMBER" | "ALUMNI";
  id: string;
  optedIn: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-6">
      <Button
        variant={optedIn ? "x-outline" : "brand"}
        className="h-36 w-full px-12"
        disabled={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            try {
              await consentToDirectoryProfile(kind, id, !optedIn);
              router.refresh();
            } catch {
              setError("Couldn't update this. Try again.");
            }
          });
        }}
      >
        {optedIn ? "Hide me from the directory" : "Show me in the directory"}
      </Button>
      {error && (
        <p role="alert" className="text-red text-[12px]">
          {error}
        </p>
      )}
    </div>
  );
}
