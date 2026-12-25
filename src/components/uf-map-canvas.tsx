"use client";

import dynamic from "next/dynamic";

export const UfMapCanvas = dynamic(
  () => import("./brazil-uf-map").then((mod) => mod.BrazilUfMap),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[28rem] w-full rounded-2xl bg-muted" aria-hidden="true" />
    ),
  },
);
