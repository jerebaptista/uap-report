/** Calendário editorial do blog: sempre America/Sao_Paulo (igual ao skip do CI). */
export const BLOG_CALENDAR_TZ = "America/Sao_Paulo";

/** YYYY-MM-DD no fuso do blog (para comparar “já postou hoje?”). */
export function isoToBrtYmd(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BLOG_CALENDAR_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

/** Data de hoje no calendário BRT (YYYY-MM-DD). */
export function nowBrtYmd(): string {
  return isoToBrtYmd(new Date().toISOString());
}

/** Data longa pt-BR no fuso do blog (listagem / post). */
export function formatBlogPublishedDatePtBR(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    timeZone: BLOG_CALENDAR_TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
