"use client";

import { useState, useEffect } from "react";

/**
 * Mostra o skeleton até o componente montar no cliente.
 * Assim cada gráfico exibe seu skeleton de forma independente;
 * nenhum espera o mapa ou outro recurso carregar.
 */
export function ChartAreaWithSkeleton({
  fallback,
  children,
}: {
  fallback: React.ReactNode;
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <>{fallback}</>;
  return <>{children}</>;
}
