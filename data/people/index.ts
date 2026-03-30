/**
 * Banco de pessoas (envolvidos + ufólogos).
 * Um único registro por pessoa; role no caso é definido por caso (CasePersonRef).
 */
import type { Person } from "@/types/case-data-v1";
import { mariaJoseCintra } from "./maria-jose-cintra";
import { turibioPereira } from "./turibio-pereira";
import { joaoPrestesFilho } from "./joao-prestes-filho";
import { antonioVillasBoas } from "./antonio-villas-boas";

const peopleBySlug: Record<string, Person> = {
  "maria-jose-cintra": mariaJoseCintra,
  "turibio-pereira": turibioPereira,
  "joao-prestes-filho": joaoPrestesFilho,
  "antonio-villas-boas": antonioVillasBoas,
};

export function getPersonBySlug(slug: string): Person | null {
  return peopleBySlug[slug] ?? null;
}

export function getAllPeople(): Person[] {
  return Object.values(peopleBySlug);
}

export function getPeopleByType(type: Person["type"]): Person[] {
  return Object.values(peopleBySlug).filter((p) => p.type === type);
}
