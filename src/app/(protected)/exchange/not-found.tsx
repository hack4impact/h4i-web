import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/exchange/EmptyState";

export default function ExchangeNotFound() {
  return (
    <div className="bg-x-canvas h-full overflow-y-auto px-32 pt-48">
      <EmptyState
        icon={SearchX}
        title="Page not available"
        action={
          <Link href="/exchange" className="btn btn-high-contrast">
            Back to projects
          </Link>
        }
      >
        This page doesn&apos;t exist, or it&apos;s only for chapter leads and
        admins.
      </EmptyState>
    </div>
  );
}
