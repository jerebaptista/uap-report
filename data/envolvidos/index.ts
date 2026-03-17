/**
 * Envolvidos: facade que lê do banco de pessoas (data/people) e expõe como CasePageEnvolvido.
 * occupation = profissão da pessoa (Person.occupation). Quando ref é passado, age vem do caso (ref.age).
 */
import type { CasePageEnvolvido, CasePageEnvolvidoRef } from "@/types/case-page-data";
import { getPersonBySlug } from "@/data/people";

export function getEnvolvidoBySlug(slug: string, ref?: CasePageEnvolvidoRef | null): CasePageEnvolvido | null {
  const p = getPersonBySlug(slug);
  if (!p) return null;
  const sex =
    p.sex === "female" ? "feminino" : p.sex === "male" ? "masculino" : undefined;
  const occupation = p.occupation ?? (p.type === "ufologist" ? "ufologo" : "outro");
  return {
    name: p.name,
    slug: p.slug,
    occupation,
    imageUrl: p.profilePic,
    description: p.description,
    sex,
    age: ref?.age ?? undefined,
    ageRange: ref?.ageRange ?? undefined,
    fontes: p.externalLinks?.map((l) => ({ url: l.url, title: l.title ?? "" })),
  };
}
