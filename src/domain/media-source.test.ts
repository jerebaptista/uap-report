import { describe, expect, it } from "vitest";

import { mediaAssetInputSchema } from "./media";
import { caseSourceInputSchema } from "./source";

describe("mediaAssetInputSchema", () => {
  const base = { kind: "PHOTO", storageUrl: "https://cdn.example.com/a.jpg" };

  it("defaults to a pending license and not approved", () => {
    const media = mediaAssetInputSchema.parse(base);
    expect(media.licenseType).toBe("RESTRICTED_PENDING");
    expect(media.isApproved).toBe(false);
  });

  it("blocks approval while the license is pending", () => {
    const result = mediaAssetInputSchema.safeParse({ ...base, isApproved: true });
    expect(result.error?.issues[0].message).toBe("media.approvedNeedsLicense");
  });

  it("approves media with a reviewed license", () => {
    expect(
      mediaAssetInputSchema.safeParse({ ...base, isApproved: true, licenseType: "PUBLIC_DOMAIN" }).success,
    ).toBe(true);
  });

  it("keeps AI illustrations apart from photos and documents", () => {
    const result = mediaAssetInputSchema.safeParse({ ...base, licenseType: "AI_ILLUSTRATIVE" });
    expect(result.error?.issues[0].message).toBe("media.aiLicenseNeedsIllustration");
    expect(
      mediaAssetInputSchema.safeParse({ ...base, kind: "ILLUSTRATION", licenseType: "AI_ILLUSTRATIVE" }).success,
    ).toBe(true);
  });
});

describe("caseSourceInputSchema", () => {
  it("accepts an official record with a reference code and no URL", () => {
    const source = caseSourceInputSchema.parse({
      kind: "OFFICIAL_RECORD",
      title: "Relatório Operação Prato",
      referenceCode: "BR DFANBSB ARX",
    });
    expect(source.url).toBeNull();
    expect(source.referenceCode).toBe("BR DFANBSB ARX");
  });

  it("rejects an invalid URL", () => {
    expect(caseSourceInputSchema.safeParse({ kind: "ARTICLE", title: "x", url: "not a url" }).success).toBe(false);
  });
});
