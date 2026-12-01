import { z } from "zod";

import { personSexSchema, witnessRoleSchema } from "./enums";
import { slugSchema } from "./slug";

export const personInputSchema = z.object({
  slug: slugSchema,
  displayName: z.string().trim().min(1),
  description: z.string().trim().min(1).nullable().default(null),
  sex: personSexSchema.default("UNKNOWN"),
  birthYear: z.number().int().min(1).max(9999).nullable().default(null),
});

// Everything except `sourceId` is optional: what the source does not say stays null.
export const caseWitnessInputSchema = z
  .object({
    personId: z.uuid(),
    sourceId: z.uuid(),
    role: witnessRoleSchema,
    occupation: z.string().trim().min(1).nullable().default(null),
    ageYears: z.number().int().min(0).max(130).nullable().default(null),
    ageBracket: z.string().trim().min(1).nullable().default(null),
    sex: personSexSchema.nullable().default(null),
    account: z.string().trim().min(1).nullable().default(null),
  })
  .superRefine((witness, ctx) => {
    if (witness.ageYears !== null && witness.ageBracket !== null) {
      ctx.addIssue({
        code: "custom",
        path: ["ageBracket"],
        message: "witness.ageYearsOrBracket",
      });
    }
  });

export type PersonInput = z.infer<typeof personInputSchema>;
export type CaseWitnessInput = z.infer<typeof caseWitnessInputSchema>;
