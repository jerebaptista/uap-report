/** Centróides aproximados das UFs (WGS84) — só para preview de inventário lean no mapa. */
export const BR_STATE_CENTROIDS: Record<string, { latitude: number; longitude: number }> = {
  AC: { latitude: -9.0238, longitude: -70.812 },
  AL: { latitude: -9.5713, longitude: -36.782 },
  AP: { latitude: 1.41, longitude: -51.77 },
  AM: { latitude: -3.4168, longitude: -65.8561 },
  BA: { latitude: -12.5797, longitude: -41.7007 },
  CE: { latitude: -5.4984, longitude: -39.3206 },
  DF: { latitude: -15.7998, longitude: -47.8645 },
  ES: { latitude: -19.1834, longitude: -40.3089 },
  GO: { latitude: -15.827, longitude: -49.8362 },
  MA: { latitude: -4.9609, longitude: -45.2744 },
  MT: { latitude: -12.6819, longitude: -56.9211 },
  MS: { latitude: -20.7722, longitude: -54.7852 },
  MG: { latitude: -18.5122, longitude: -44.555 },
  PA: { latitude: -3.79, longitude: -52.48 },
  PB: { latitude: -7.24, longitude: -36.782 },
  PR: { latitude: -24.89, longitude: -51.55 },
  PE: { latitude: -8.38, longitude: -37.86 },
  PI: { latitude: -7.7183, longitude: -42.7289 },
  RJ: { latitude: -22.25, longitude: -42.66 },
  RN: { latitude: -5.4026, longitude: -36.9541 },
  RS: { latitude: -30.17, longitude: -53.5 },
  RO: { latitude: -10.83, longitude: -63.34 },
  RR: { latitude: 2.07, longitude: -61.33 },
  SC: { latitude: -27.2423, longitude: -50.2189 },
  SP: { latitude: -22.19, longitude: -48.79 },
  SE: { latitude: -10.57, longitude: -37.45 },
  TO: { latitude: -10.17, longitude: -48.2982 },
};

export function getStateCentroid(state: string | null | undefined): {
  latitude: number;
  longitude: number;
} | null {
  if (!state) return null;
  const uf = state.trim().toUpperCase();
  return BR_STATE_CENTROIDS[uf] ?? null;
}

/** Offset estável (~até 0.35°) para não empilhar pins da mesma UF. */
export function jitterFromSlug(
  slug: string,
  base: { latitude: number; longitude: number }
): { latitude: number; longitude: number } {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) | 0;
  const ang = ((h >>> 0) % 360) * (Math.PI / 180);
  const r = 0.08 + ((h >>> 8) % 100) / 400; // ~0.08–0.33°
  return {
    latitude: base.latitude + Math.sin(ang) * r,
    longitude: base.longitude + Math.cos(ang) * r,
  };
}
