/**
 * Banco de pessoas (envolvidos + ufólogos).
 * Um único registro por pessoa; role no caso é definido por caso (CasePersonRef).
 */
import type { Person } from "@/types/case-data-v1";

const peopleBySlug: Record<string, Person> = {};

export function getPersonBySlug(slug: string): Person | null {
  return peopleBySlug[slug] ?? null;
}

export function getAllPeople(): Person[] {
  return Object.values(peopleBySlug);
}

export function getPeopleByType(type: Person["type"]): Person[] {
  return Object.values(peopleBySlug).filter((p) => p.type === type);
}
