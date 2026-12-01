import { describe, expect, it } from "vitest";

import { defaultLocale, isLocale, resolveLocale } from "@/i18n/config";

describe("locale helpers", () => {
  it("defaults to pt-BR", () => {
    expect(defaultLocale).toBe("pt-BR");
  });

  it.each(["pt-BR", "pt-PT"])("accepts %s", (value) => {
    expect(isLocale(value)).toBe(true);
    expect(resolveLocale(value)).toBe(value);
  });

  it.each([undefined, "", "en", "pt", "pt-br", "fr-FR"])(
    "falls back to the default locale for %s",
    (value) => {
      expect(isLocale(value)).toBe(false);
      expect(resolveLocale(value)).toBe(defaultLocale);
    },
  );
});
