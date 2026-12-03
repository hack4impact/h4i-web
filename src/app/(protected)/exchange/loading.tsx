import { Skeleton } from "@/components/ui/Skeleton";

export default function ExchangeLoading() {
  return (
    <div className="bg-x-canvas h-full overflow-y-auto pt-32" aria-busy>
      <span className="sr-only" role="status">
        Loading projects…
      </span>
      <div className="space-y-6 px-32 py-12">
        <Skeleton className="h-24 w-200" />
        <Skeleton className="h-14 w-280" />
      </div>
      <div className="space-y-12 px-32 pt-16">
        <Skeleton className="h-32 w-full" />
        <div className="flex gap-12">
          <Skeleton className="h-32 w-160" />
          <Skeleton className="h-32 w-160" />
          <Skeleton className="h-32 w-160" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-16 px-32 pt-40 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="border-separator border">
            <Skeleton className="h-96" />
            <div className="space-y-8 p-16">
              <Skeleton className="h-10 w-1/2" />
              <Skeleton className="h-18 w-4/5" />
              <Skeleton className="h-14 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
