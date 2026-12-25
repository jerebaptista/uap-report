import { describe, expect, it } from "vitest";

import { isDocumentMedia, isDriveUrl, isImageMedia, mediaLabel } from "./media";

describe("wiki media", () => {
  it("treats a Drive PDF as a document link, not an image", () => {
    const media = {
      kind: "OFFICIAL_DOCUMENT" as const,
      storageUrl: "https://drive.google.com/file/d/abc/view",
    };
    expect(isDriveUrl(media.storageUrl)).toBe(true);
    expect(isDocumentMedia(media)).toBe(true);
    expect(isImageMedia(media)).toBe(false);
  });

  it("matches Drive by hostname, not by a substring in the URL", () => {
    expect(isDriveUrl("https://docs.google.com/document/d/abc")).toBe(true);
    expect(isDriveUrl("https://DRIVE.GOOGLE.COM/file/d/abc/view")).toBe(true);
    expect(isDriveUrl("https://evil.example/?next=https://drive.google.com/file")).toBe(false);
    expect(isDriveUrl("https://drive.google.com.evil.example/file")).toBe(false);
    expect(isDriveUrl("not-a-url")).toBe(false);
  });

  it("shows a pending storage photo as an image", () => {
    const media = {
      kind: "PHOTO" as const,
      storageUrl: "https://storage.example.org/pending.jpg",
    };
    expect(isImageMedia(media)).toBe(true);
    expect(isDocumentMedia(media)).toBe(false);
  });

  it("uses the caption, then the author, then a fallback label", () => {
    expect(
      mediaLabel(
        {
          caption: "Documento do caso",
          authorOrCollection: "Arquivo",
          storageUrl: "https://drive.google.com/file/d/abc/view",
        },
        "Documento",
      ),
    ).toBe("Documento do caso");
    expect(
      mediaLabel(
        {
          caption: null,
          authorOrCollection: null,
          storageUrl: "https://drive.google.com/file/d/abc/view",
        },
        "Documento",
      ),
    ).toBe("Documento");
  });
});
