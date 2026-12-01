import { beforeEach, describe, expect, it, vi } from "vitest";

import { defaultLocale, localeCookieName } from "@/i18n/config";
import { getRequestLocale } from "@/i18n/server";

const cookieValues = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieValues.get(name);
      return value === undefined ? undefined : { name, value };
    },
  }),
}));

beforeEach(() => cookieValues.clear());

describe("getRequestLocale", () => {
  it("falls back to pt-BR when there is no locale cookie", async () => {
    expect(await getRequestLocale()).toBe(defaultLocale);
    expect(defaultLocale).toBe("pt-BR");
  });

  it("uses a supported locale from the locale cookie", async () => {
    cookieValues.set(localeCookieName, "pt-PT");
    expect(await getRequestLocale()).toBe("pt-PT");
  });

  it("ignores an unsupported cookie value", async () => {
    cookieValues.set(localeCookieName, "fr-FR");
    expect(await getRequestLocale()).toBe(defaultLocale);
  });

  it("reads the cookie named locale", () => {
    expect(localeCookieName).toBe("locale");
  });
});
