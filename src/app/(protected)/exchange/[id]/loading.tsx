import { Skeleton } from "@/components/ui/Skeleton";

export default function ListingLoading() {
  return (
    <div className="bg-x-canvas h-full overflow-y-auto" aria-busy>
      <span className="sr-only" role="status">
        Loading project…
      </span>
      <div className="mx-auto max-w-[1120px] px-32 pt-32 pb-48">
        <Skeleton className="h-14 w-120" />
        <Skeleton className="mt-16 h-160" />
        <div className="grid gap-32 pt-24 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-12">
            <Skeleton className="h-24 w-3/4" />
            <Skeleton className="h-14 w-1/2" />
            <div className="space-y-8 pt-24">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-2/3" />
            </div>
          </div>
          <div className="space-y-16">
            <Skeleton className="h-120" />
            <Skeleton className="h-200" />
          </div>
        </div>
      </div>
    </div>
  );
}
