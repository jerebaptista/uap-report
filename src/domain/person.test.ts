import { describe, expect, it } from "vitest";

import { caseWitnessInputSchema, personInputSchema } from "./person";

const uuid = "123e4567-e89b-42d3-a456-426614174000";

describe("personInputSchema", () => {
  it("accepts a person and leaves undocumented fields null", () => {
    const person = personInputSchema.parse({ slug: "joao-prestes", displayName: "João Prestes" });
    expect(person).toEqual({
      slug: "joao-prestes",
      displayName: "João Prestes",
      description: null,
      sex: "UNKNOWN",
      birthYear: null,
    });
  });

  it("rejects an invalid slug and an empty name", () => {
    expect(personInputSchema.safeParse({ slug: "João", displayName: "João" }).success).toBe(false);
    expect(personInputSchema.safeParse({ slug: "joao", displayName: " " }).success).toBe(false);
  });
});

describe("caseWitnessInputSchema", () => {
  const base = { personId: uuid, sourceId: uuid, role: "WITNESS" };

  it("requires a source for attribution", () => {
    expect(caseWitnessInputSchema.safeParse({ personId: uuid, role: "WITNESS" }).success).toBe(false);
  });

  it("keeps age, sex and occupation null when the source does not say", () => {
    const witness = caseWitnessInputSchema.parse(base);
    expect(witness.ageYears).toBeNull();
    expect(witness.ageBracket).toBeNull();
    expect(witness.sex).toBeNull();
    expect(witness.occupation).toBeNull();
  });

  it("does not take both an exact age and an age bracket", () => {
    const result = caseWitnessInputSchema.safeParse({ ...base, ageYears: 34, ageBracket: "30-39" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("witness.ageYearsOrBracket");
  });
});
