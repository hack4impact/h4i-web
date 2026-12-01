import { cn } from "@/lib/utils";

// A placeholder block shown while content loads.
export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("bg-panel animate-pulse", className)} />
  );
}
