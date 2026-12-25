import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function MetricsLoading() {
  return (
    <div
      aria-busy="true"
      className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14"
    >
      <div className="flex max-w-2xl flex-col gap-3">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-5 w-full" />
      </div>
      <div
        data-slot="hero-globe-loading"
        className="grid items-center gap-8 rounded-3xl border px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-2 lg:gap-10"
      >
        <div className="flex max-w-xl flex-col gap-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-4/5" />
          <div className="mt-4 grid grid-cols-2 gap-6">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        </div>
        <Skeleton className="mx-auto aspect-square w-full max-w-[min(100%,34rem)] rounded-full" />
      </div>
      <Card>
        <CardContent className="flex flex-col gap-3">
          <Skeleton className="h-5 w-2/5" />
          <Skeleton className="h-8 w-16" />
        </CardContent>
      </Card>
    </div>
  );
}
