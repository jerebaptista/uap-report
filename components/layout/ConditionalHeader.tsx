"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Header } from "@/components/layout/Header";

function HeaderFallback() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur h-14">
      <div className="grid grid-cols-3 h-14 items-center gap-4 px-4 w-full">
        <div className="h-6 w-32 rounded bg-muted/50 animate-pulse" />
        <div className="h-9 max-w-md mx-auto rounded-md bg-muted/50 animate-pulse" />
        <div className="flex justify-end gap-2">
          <div className="h-9 w-20 rounded bg-muted/50 animate-pulse" />
          <div className="h-9 w-9 rounded bg-muted/50 animate-pulse" />
        </div>
      </div>
    </header>
  );
}

export function ConditionalHeader() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return (
    <Suspense fallback={<HeaderFallback />}>
      <Header />
    </Suspense>
  );
}
