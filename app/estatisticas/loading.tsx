import { Skeleton } from "@/components/ui/skeleton";
import { SkeletonCard } from "@/components/ui/skeleton-card";
import { Footer } from "@/components/layout/Footer";

export default function EstatisticasLoading() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="container mx-auto px-4 py-8 max-w-screen-2xl flex-1 flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>

        {/* 6 cards de totais (casos, objetos, seres, testemunhas, vítimas, óbitos) */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border bg-card p-4 flex flex-col min-h-[100px] justify-center"
            >
              <div className="flex items-center gap-2 mb-1">
                <Skeleton className="h-5 w-5 shrink-0 rounded" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-9 w-12 mt-2" />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-12 rounded-xl border bg-card p-4 flex flex-col min-h-[240px]">
            <Skeleton className="h-5 w-28 mb-2" />
            <Skeleton className="h-[180px] w-full rounded-lg" />
          </div>
          <div className="lg:col-span-4">
            <SkeletonCard contentMinHeight="360px" />
          </div>
          <div className="lg:col-span-4">
            <SkeletonCard contentMinHeight="360px" />
          </div>
          <div className="lg:col-span-4">
            <SkeletonCard contentMinHeight="360px" />
          </div>
          <div className="lg:col-span-6">
            <SkeletonCard contentMinHeight="420px" />
          </div>
          <div className="lg:col-span-6">
            <SkeletonCard contentMinHeight="420px" />
          </div>
          <div className="lg:col-span-12">
            <Skeleton className="h-6 w-48" />
          </div>
          <div className="lg:col-span-4">
            <SkeletonCard contentMinHeight="360px" />
          </div>
          <div className="lg:col-span-4">
            <SkeletonCard contentMinHeight="360px" />
          </div>
          <div className="lg:col-span-4">
            <SkeletonCard contentMinHeight="360px" />
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
