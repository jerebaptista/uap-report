import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonCard } from "@/components/ui/skeleton-card";
import { Footer } from "@/components/layout/Footer";

export default function EstatisticasLoading() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="container mx-auto px-4 py-8 max-w-7xl flex-1 flex flex-col gap-5">
        <Skeleton className="h-9 w-48" />

        <div className="grid grid-cols-1 lg:grid-cols-6 gap-5">
          <div className="lg:col-span-2 rounded-xl border bg-card p-4 flex flex-col justify-center items-center min-h-[200px]">
            <Skeleton className="h-5 w-12 mb-2" />
            <Skeleton className="h-9 w-10" />
            <Skeleton className="h-4 w-10 mt-2" />
          </div>
          <div className="lg:col-span-4 rounded-xl border bg-card p-4">
            <Skeleton className="h-5 w-28 mb-4" />
            <Skeleton className="h-[280px] w-full rounded-lg" />
          </div>
          <div className="lg:col-span-3">
            <SkeletonCard contentAspectRatio="23/20" contentMinHeight="420px" />
          </div>
          <div className="lg:col-span-3">
            <SkeletonCard contentMinHeight="280px" />
          </div>
          <div className="lg:col-span-2">
            <SkeletonCard contentMinHeight="280px" />
          </div>
          <div className="lg:col-span-2">
            <SkeletonCard contentMinHeight="280px" />
          </div>
          <div className="lg:col-span-2">
            <SkeletonCard contentMinHeight="280px" />
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
