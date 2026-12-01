// @vitest-environment node
import { describe, expect, it } from "vitest";

import { Prisma, type IngestionBatch } from "@/generated/prisma/client";

import { toIngestionBatchRecord } from "./ingestion";

const row: IngestionBatch = {
  id: "4b0b6a4e-1c1f-4a5e-9d3c-2f1a6b7c8d9e",
  label: null,
  status: "PENDING",
  targetCount: 100,
  budgetLimitUsd: new Prisma.Decimal("250.5"),
  tokensUsed: BigInt(1500),
  createdAt: new Date("2026-12-01T00:00:00.000Z"),
  startedAt: null,
  finishedAt: null,
};

describe("toIngestionBatchRecord", () => {
  it("keeps the budget as a two-place decimal string and tokens as a number", () => {
    expect(toIngestionBatchRecord(row)).toMatchObject({
      budgetLimitUsd: "250.50",
      tokensUsed: 1500,
    });
  });

  it("refuses a token count beyond a safe integer", () => {
    expect(() =>
      toIngestionBatchRecord({ ...row, tokensUsed: BigInt(Number.MAX_SAFE_INTEGER) + BigInt(2) }),
    ).toThrow(RangeError);
  });
});
