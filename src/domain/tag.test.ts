import { describe, expect, it } from "vitest";

import { tagProposalResolutionSchema } from "./tag";

const tagId = "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e";

function issueMessages(input: unknown) {
  const result = tagProposalResolutionSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe("tagProposalResolutionSchema", () => {
  it.each(["APPROVED", "MERGED"])("requires the resolved tag when %s", (status) => {
    expect(issueMessages({ status })).toContain("tagProposal.resolvedTagRequired");
    expect(issueMessages({ status, resolvedTagId: tagId })).toEqual([]);
  });

  it("refuses a tag on a rejected proposal", () => {
    expect(issueMessages({ status: "REJECTED" })).toEqual([]);
    expect(issueMessages({ status: "REJECTED", resolvedTagId: tagId })).toContain(
      "tagProposal.rejectedHasNoTag",
    );
  });

  it("cannot move a proposal back to PENDING", () => {
    expect(tagProposalResolutionSchema.safeParse({ status: "PENDING" }).success).toBe(false);
  });
});
