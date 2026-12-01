import { afterEach, describe, expect, it, vi } from "vitest";

import { getContactEmail, getSiteUrl } from "@/lib/site";

afterEach(() => vi.unstubAllEnvs());

describe("site config", () => {
  it("defaults the site URL to the production domain", () => {
    vi.stubEnv("SITE_URL", "");
    expect(getSiteUrl().origin).toBe("https://uapreport.app");
  });

  it("reads the site URL and contact email from the environment", () => {
    vi.stubEnv("SITE_URL", "https://staging.example.org");
    vi.stubEnv("CONTACT_EMAIL", "contact@example.org");
    expect(getSiteUrl().origin).toBe("https://staging.example.org");
    expect(getContactEmail()).toBe("contact@example.org");
  });

  it("has no contact email unless configured", () => {
    vi.stubEnv("CONTACT_EMAIL", "");
    expect(getContactEmail()).toBeUndefined();
  });
});
