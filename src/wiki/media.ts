import type { MediaAssetRecord } from "@/domain";

const DRIVE_HOSTS = new Set(["drive.google.com", "docs.google.com"]);

export function isDriveUrl(url: string): boolean {
  try {
    return DRIVE_HOSTS.has(new URL(url).hostname.toLowerCase());
  } catch {
    return false;
  }
}

// Detect audio by path extension before kind-based image/document classification.
// Query strings are ignored; matching is case-insensitive. Enum media_kind is unchanged.
export function isMp3StorageUrl(storageUrl: string): boolean {
  try {
    return /\.mp3$/i.test(new URL(storageUrl).pathname);
  } catch {
    const path = storageUrl.split(/[?#]/, 1)[0] ?? storageUrl;
    return /\.mp3$/i.test(path);
  }
}

export function isAudioMedia(media: Pick<MediaAssetRecord, "storageUrl">): boolean {
  return isMp3StorageUrl(media.storageUrl);
}

export function isDocumentMedia(media: Pick<MediaAssetRecord, "kind" | "storageUrl">): boolean {
  if (isAudioMedia(media)) return false;
  return (
    media.kind === "OFFICIAL_DOCUMENT" ||
    isDriveUrl(media.storageUrl) ||
    /\.pdf(?:$|[?#])/i.test(media.storageUrl)
  );
}

export function isImageMedia(media: Pick<MediaAssetRecord, "kind" | "storageUrl">): boolean {
  if (isAudioMedia(media)) return false;
  return !isDocumentMedia(media) && !isDriveUrl(media.storageUrl);
}

export function mediaLabel(
  media: Pick<MediaAssetRecord, "caption" | "authorOrCollection" | "storageUrl">,
  fallback: string,
): string {
  if (media.caption) return media.caption;
  if (media.authorOrCollection) return media.authorOrCollection;
  try {
    const path = new URL(media.storageUrl).pathname.split("/").filter(Boolean);
    const last = path[path.length - 1];
    if (last && last !== "view") return decodeURIComponent(last);
  } catch {
    // Keep the fallback when the stored address is not a URL.
  }
  return fallback;
}
