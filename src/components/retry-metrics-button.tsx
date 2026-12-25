"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

type RetryMetricsButtonProps = {
  label: string;
};

export function RetryMetricsButton({ label }: RetryMetricsButtonProps) {
  const router = useRouter();

  return (
    <Button type="button" onClick={() => router.refresh()}>
      {label}
    </Button>
  );
}
