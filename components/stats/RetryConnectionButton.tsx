"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";

export function RetryConnectionButton() {
  const router = useRouter();
  return (
    <div
      className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
      role="alert"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden />
        <div>
          <p className="font-medium text-foreground">Houve um erro de conexão com o Supabase.</p>
          <p className="text-sm text-muted-foreground mt-0.5">
            Verifique sua conexão e tente novamente.
          </p>
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        onClick={() => router.refresh()}
        className="shrink-0"
      >
        Tentar novamente
      </Button>
    </div>
  );
}
