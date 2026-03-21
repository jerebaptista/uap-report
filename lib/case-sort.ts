import type { CaseListItem } from "@/data/casos";

const PRECISION_RANK: Record<CaseListItem["datePrecision"], number> = {
  exact: 0,
  month: 1,
  year: 2,
};

function dateParts(c: CaseListItem): { y: number; m: number; d: number; p: number } {
  const m = c.date.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
  const y = m?.[1] ? Number(m[1]) : c.year;
  const mm = m?.[2] ? Number(m[2]) : 0;
  const dd = m?.[3] ? Number(m[3]) : 0;
  return { y, m: mm, d: dd, p: PRECISION_RANK[c.datePrecision] ?? 9 };
}

/** Mais novo primeiro; sem dia/mês caem para o fim dentro do mesmo período. */
export function compareCasesByDateDesc(a: CaseListItem, b: CaseListItem): number {
  const A = dateParts(a);
  const B = dateParts(b);
  if (A.y !== B.y) return B.y - A.y;
  if (A.m !== B.m) return B.m - A.m;
  if (A.d !== B.d) return B.d - A.d;
  if (A.p !== B.p) return A.p - B.p;
  return a.title.localeCompare(b.title);
}

