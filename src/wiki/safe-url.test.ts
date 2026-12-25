import { describe, expect, it } from "vitest";

import { isSafeHttpUrl } from "./safe-url";

describe("isSafeHttpUrl", () => {
  it("accepts http and https URLs", () => {
    expect(isSafeHttpUrl("https://example.org/fonte")).toBe(true);
    expect(isSafeHttpUrl("http://example.org/arquivo")).toBe(true);
    expect(isSafeHttpUrl("HTTPS://example.org/fonte")).toBe(true);
  });

  it("rejects javascript and data URLs", () => {
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,fonte")).toBe(false);
    expect(isSafeHttpUrl("data:image/png;base64,aaaa")).toBe(false);
  });
});
