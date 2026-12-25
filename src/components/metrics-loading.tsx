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
      <Card>
        <CardContent className="flex flex-col gap-3">
          <Skeleton className="h-5 w-2/5" />
          <Skeleton className="h-8 w-16" />
        </CardContent>
      </Card>
    </div>
  );
}
