import { Skeleton } from "@/components/ui/Skeleton";

export default function ClaimsLoading() {
  return (
    <div className="bg-x-canvas h-full overflow-y-auto pt-32" aria-busy>
      <span className="sr-only" role="status">
        Loading claim requests…
      </span>
      <div className="space-y-6 px-32 py-12">
        <Skeleton className="h-24 w-200" />
        <Skeleton className="h-14 w-280" />
      </div>
      <div className="max-w-[960px] space-y-16 px-32 pt-24">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="space-y-6">
            <Skeleton className="h-18 w-2/5" />
            <Skeleton className="h-14 w-3/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
