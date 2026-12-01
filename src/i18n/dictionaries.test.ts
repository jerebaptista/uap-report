import { describe, expect, it } from "vitest";

import { locales } from "@/i18n/config";
import { dictionaries, getDictionary } from "@/i18n/dictionaries";
import { navigationItems } from "@/lib/navigation";

import { translate } from "./translate";

function flatten(node: unknown, prefix = ""): Record<string, string> {
  if (typeof node === "string") return { [prefix]: node };
  return Object.entries(node as Record<string, unknown>).reduce(
    (acc, [key, value]) => ({
      ...acc,
      ...flatten(value, prefix ? `${prefix}.${key}` : key),
    }),
    {},
  );
}

const flat = {
  "pt-BR": flatten(dictionaries["pt-BR"]),
  "pt-PT": flatten(dictionaries["pt-PT"]),
};

describe("dictionaries", () => {
  it("registers a dictionary for every supported locale", () => {
    expect(Object.keys(dictionaries).sort()).toEqual([...locales].sort());
  });

  it("keeps pt-BR and pt-PT keys in exact parity", () => {
    expect(Object.keys(flat["pt-PT"]).sort()).toEqual(
      Object.keys(flat["pt-BR"]).sort(),
    );
  });

  it.each(locales)("has no empty copy in %s", (locale) => {
    for (const [key, value] of Object.entries(flat[locale])) {
      expect(value.trim(), `empty value for ${key}`).not.toBe("");
    }
  });

  it.each(locales)("has no em dashes in %s", (locale) => {
    for (const [key, value] of Object.entries(flat[locale])) {
      expect(value, `em dash in ${key}`).not.toContain(" — ");
    }
  });

  it("uses distinct European Portuguese copy where the variants differ", () => {
    expect(flat["pt-PT"]["common.comingSoon"]).toBe("Brevemente");
    expect(flat["pt-BR"]["common.comingSoon"]).toBe("Em breve");
  });
});

describe("translate", () => {
  it.each(locales)("resolves a nested key in %s", (locale) => {
    expect(translate(getDictionary(locale), "navigation.cases")).toBe("Casos");
  });

  it("resolves every navigation label in every locale", () => {
    for (const locale of locales) {
      for (const item of navigationItems) {
        expect(
          translate(getDictionary(locale), item.labelKey).length,
        ).toBeGreaterThan(0);
      }
    }
  });

  it("throws for a key that does not exist", () => {
    expect(() =>
      translate(getDictionary("pt-BR"), "navigation.missing" as never),
    ).toThrow(/Missing translation/);
  });
});
