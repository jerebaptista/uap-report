import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface SkeletonCardProps {
  className?: string;
  /** Altura mínima da área de conteúdo (ex: "280px", "420px"). */
  contentMinHeight?: string;
  /** Aspect ratio do conteúdo (ex: "23/20" para mapa). */
  contentAspectRatio?: string;
}

export function SkeletonCard({
  className,
  contentMinHeight = "280px",
  contentAspectRatio,
}: SkeletonCardProps) {
  const contentStyle: React.CSSProperties = contentAspectRatio
    ? { aspectRatio: contentAspectRatio, minHeight: "420px" }
    : { minHeight: contentMinHeight };

  return (
    <div
      className={cn(
        "rounded-xl border bg-card p-4 flex flex-col min-h-0",
        className
      )}
    >
      <Skeleton className="h-5 w-32 mb-2 shrink-0" />
      <Skeleton
        className="w-full flex-1 rounded-lg"
        style={contentStyle}
      />
    </div>
  );
}
