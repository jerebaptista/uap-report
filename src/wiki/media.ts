import type { MediaAssetRecord } from "@/domain";

export function isDriveUrl(url: string): boolean {
  return /(?:drive|docs)\.google\.com/i.test(url);
}

export function isDocumentMedia(media: Pick<MediaAssetRecord, "kind" | "storageUrl">): boolean {
  return (
    media.kind === "OFFICIAL_DOCUMENT" ||
    isDriveUrl(media.storageUrl) ||
    /\.pdf(?:$|[?#])/i.test(media.storageUrl)
  );
}

export function isImageMedia(media: Pick<MediaAssetRecord, "kind" | "storageUrl">): boolean {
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
