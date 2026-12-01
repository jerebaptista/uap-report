import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type PageShellProps = {
  title: string;
  description: string;
  badge?: string;
  children?: React.ReactNode;
};

export function PageShell({
  title,
  description,
  badge,
  children,
}: PageShellProps) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 sm:py-14">
      <header className="flex max-w-2xl flex-col gap-3">
        {badge && <Badge variant="secondary">{badge}</Badge>}
        <h1 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="text-base text-muted-foreground">{description}</p>
      </header>

      {children ?? (
        <Card>
          <CardContent className="flex flex-col gap-3">
            <Skeleton className="h-5 w-2/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
