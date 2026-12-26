import { describe, expect, it } from "vitest";

import {
  isAudioMedia,
  isDocumentMedia,
  isDriveUrl,
  isImageMedia,
  isMp3StorageUrl,
  mediaLabel,
} from "./media";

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
    expect(isAudioMedia(media)).toBe(false);
  });

  it("classifies a .mp3 stored as photo as audio, never as an image", () => {
    const media = {
      kind: "PHOTO" as const,
      storageUrl: "https://storage.example.org/case-media/8351/entrevista.mp3",
    };
    expect(isMp3StorageUrl(media.storageUrl)).toBe(true);
    expect(isAudioMedia(media)).toBe(true);
    expect(isImageMedia(media)).toBe(false);
    expect(isDocumentMedia(media)).toBe(false);
  });

  it("detects .mp3 with a query string and ignores case", () => {
    const media = {
      kind: "PHOTO" as const,
      storageUrl: "https://storage.example.org/case-media/8351/entrevista.MP3?token=abc&x=1",
    };
    expect(isMp3StorageUrl(media.storageUrl)).toBe(true);
    expect(isAudioMedia(media)).toBe(true);
    expect(isImageMedia(media)).toBe(false);
  });

  it("keeps official_document .mp3 files accessible as audio", () => {
    const media = {
      kind: "OFFICIAL_DOCUMENT" as const,
      storageUrl: "https://storage.example.org/case-media/audio/depoimento.mp3",
    };
    expect(isAudioMedia(media)).toBe(true);
    expect(isDocumentMedia(media)).toBe(false);
    expect(isImageMedia(media)).toBe(false);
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
