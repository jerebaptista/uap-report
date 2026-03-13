/**
 * YouTube Data API v3 — busca vídeos sobre o caso.
 * Prioriza: mais visualizações, recentes, longos (documentários).
 * Requer YOUTUBE_API_KEY no .env (Google Cloud Console).
 */

export interface YouTubeVideo {
  url: string;
  title: string;
  channelTitle: string;
  viewCount: number;
  publishedAt: string;
  duration: string;
  durationSeconds: number;
}

const YOUTUBE_SEARCH = "https://www.googleapis.com/youtube/v3/search";
const YOUTUBE_VIDEOS = "https://www.googleapis.com/youtube/v3/videos";

function parseDuration(iso: string): number {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const h = parseInt(match[1] ?? "0", 10);
  const m = parseInt(match[2] ?? "0", 10);
  const s = parseInt(match[3] ?? "0", 10);
  return h * 3600 + m * 60 + s;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}min`;
  if (m > 0) return `${m}min ${s}s`;
  return `${s}s`;
}

/**
 * Busca vídeos no YouTube sobre o caso. Ordena por viewCount, filtra recentes (últimos 10 anos) e prioriza longos (>= 5 min).
 */
export async function searchCaseVideos(
  nomeCaso: string,
  data?: string,
  local?: string,
  maxResults: number = 10
): Promise<YouTubeVideo[]> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return [];

  const query = [nomeCaso, "UFO", "Brasil"].filter(Boolean).join(" ");
  const publishedAfter = new Date();
  publishedAfter.setFullYear(publishedAfter.getFullYear() - 10);
  const publishedAfterStr = publishedAfter.toISOString();

  try {
    const searchRes = await fetch(
      `${YOUTUBE_SEARCH}?part=snippet&type=video&q=${encodeURIComponent(query)}&order=viewCount&maxResults=${Math.min(maxResults, 25)}&publishedAfter=${publishedAfterStr}&key=${apiKey}`
    );
    if (!searchRes.ok) return [];
    const searchData = (await searchRes.json()) as {
      items?: { id: { videoId: string }; snippet: { title: string; channelTitle: string; publishedAt: string } }[];
    };
    const items = searchData.items ?? [];
    if (items.length === 0) return [];

    const ids = items.map((i) => i.id.videoId).join(",");
    const videosRes = await fetch(
      `${YOUTUBE_VIDEOS}?part=statistics,contentDetails&id=${ids}&key=${apiKey}`
    );
    if (!videosRes.ok) return [];
    const videosData = (await videosRes.json()) as {
      items?: {
        id: string;
        statistics: { viewCount: string };
        contentDetails: { duration: string };
      }[];
    };
    const details = new Map(
      (videosData.items ?? []).map((v) => [
        v.id,
        {
          viewCount: parseInt(v.statistics?.viewCount ?? "0", 10),
          duration: v.contentDetails?.duration ?? "PT0S",
        },
      ])
    );

    const videos: YouTubeVideo[] = items
      .map((item) => {
        const d = details.get(item.id.videoId);
        if (!d) return null;
        const durationSeconds = parseDuration(d.duration);
        return {
          url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
          title: item.snippet.title,
          channelTitle: item.snippet.channelTitle,
          viewCount: d.viewCount,
          publishedAt: item.snippet.publishedAt,
          duration: formatDuration(durationSeconds),
          durationSeconds,
        };
      })
      .filter((v): v is YouTubeVideo => v != null);

    videos.sort((a, b) => {
      if (b.viewCount !== a.viewCount) return b.viewCount - a.viewCount;
      return b.durationSeconds - a.durationSeconds;
    });

    const minDuration = 5 * 60;
    const long = videos.filter((v) => v.durationSeconds >= minDuration);
    const short = videos.filter((v) => v.durationSeconds < minDuration);
    return [...long, ...short].slice(0, maxResults);
  } catch {
    return [];
  }
}
