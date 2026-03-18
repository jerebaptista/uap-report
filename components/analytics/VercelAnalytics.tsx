"use client";

import { Analytics } from "@vercel/analytics/react";

/** Cliente: evita falha de build com @vercel/analytics/next no webpack do layout. */
export function VercelAnalytics() {
  return <Analytics />;
}
