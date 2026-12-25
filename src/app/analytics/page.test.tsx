import { describe, expect, it, vi } from "vitest";

import AnalyticsPage from "@/app/analytics/page";

const redirect = vi.fn();

vi.mock("next/navigation", () => ({
  redirect: (url: string) => redirect(url),
}));

describe("AnalyticsPage", () => {
  it("redirects /analytics?year=1996 to /?year=1996", async () => {
    await AnalyticsPage({
      searchParams: Promise.resolve({ year: "1996" }),
    });

    expect(redirect).toHaveBeenCalledWith("/?year=1996");
  });
});
