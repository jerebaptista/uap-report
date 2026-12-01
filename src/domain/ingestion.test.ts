import { describe, expect, it } from "vitest";

import { usdAmountSchema } from "./ingestion";

describe("usdAmountSchema", () => {
  it.each(["0", "12", "12.5", "12.50", "99999999.99"])("accepts %s", (value) => {
    expect(usdAmountSchema.safeParse(value).success).toBe(true);
  });

  it.each(["", "-1", "1.234", "1e3", "100000000"])("rejects %s", (value) => {
    expect(usdAmountSchema.safeParse(value).success).toBe(false);
  });
});
