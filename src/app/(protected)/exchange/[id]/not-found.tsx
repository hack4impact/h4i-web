import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/exchange/EmptyState";

export default function ListingNotFound() {
  return (
    <div className="bg-x-canvas h-full overflow-y-auto px-32 pt-48">
      <EmptyState
        icon={SearchX}
        title="Project not found"
        action={
          <Link href="/exchange" className="btn btn-high-contrast">
            Back to projects
          </Link>
        }
      >
        It may have been withdrawn by its chapter, or the link is wrong. If you
        were trying to edit it, only the sourcing chapter&apos;s leads and
        admins can.
      </EmptyState>
    </div>
  );
}
